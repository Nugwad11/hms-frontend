import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDate, formatNumber } from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";
import {
  AddCategoryButton,
  EditCategoryButton,
  DeleteCategoryButton,
} from "@/components/dashboard/user-category-modal";
import { BulkUploadCategoriesButton } from "@/components/dashboard/bulk-upload-categories-modal";
import { AssignCategoryStaffButton } from "@/components/dashboard/assign-category-staff-modal";
import type { UserCategoryRecord } from "@/lib/user-categories";

export const metadata: Metadata = {
  title: "User categories",
};

export default async function AdminUserCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search } = await searchParams;
  const query = (search ?? "").trim();
  const categories = await serverApiFetch<UserCategoryRecord[]>("/admin/user-categories");
  const filteredCategories = query
    ? categories.filter((category) => {
        const haystack = `${category.name} ${category.key} ${category.description ?? ""}`.toLowerCase();
        return haystack.includes(query.toLowerCase());
      })
    : categories;

  const activeCount = categories.filter((category) => category.active).length;
  const inactiveCount = categories.filter((category) => !category.active).length;

  return (
    <div className="mx-auto max-w-[100rem] space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="User categories"
        description="Organise staff by practice group, grade or employment class for reporting and scheduling."
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(categories.length)}</span> total
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(activeCount)}</span> active
            </div>
            <div className="text-sm text-ink-soft">
              <span className="font-medium text-ink">{formatNumber(inactiveCount)}</span> inactive
            </div>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <BulkUploadCategoriesButton />
            <AddCategoryButton />
          </div>
        }
      />

      <Panel>
        <PanelHeader
          title={query ? `Matches for “${query}”` : "All categories"}
          count={filteredCategories.length}
          description="Search by name, key or description."
        />

        <div className="flex flex-col gap-3 border-b border-line px-4 pb-4 pt-2 md:flex-row md:items-center md:justify-between">
          <form method="get" className="flex w-full max-w-md gap-2">
            <input
              name="search"
              defaultValue={query}
              placeholder="Search categories"
              className="w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink outline-none ring-0"
            />
            <button type="submit" className={buttonClasses("secondary", "sm")}>
              Search
            </button>
          </form>

          {query ? (
            <Link href="/dashboard/admin/user-categories" className={buttonClasses("ghost", "sm")}>
              Clear
            </Link>
          ) : null}
        </div>

        {filteredCategories.length === 0 ? (
          <EmptyState
            title="No categories found"
            description={
              query
                ? `No category matches “${query}”.`
                : "No user categories have been created for this facility yet."
            }
            action={
              query ? (
                <Link href="/dashboard/admin/user-categories" className={buttonClasses("primary", "sm")}>
                  Clear filter
                </Link>
              ) : (
                <AddCategoryButton label="Create first category" />
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[58rem] border-collapse text-left text-[0.8125rem]">
              <thead>
                <tr>
                  <Th>Category</Th>
                  <Th>Key</Th>
                  <Th>Staff</Th>
                  <Th>Status</Th>
                  <Th>Updated</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((category) => (
                  <tr key={category.id} className="hover:bg-canvas-alt/60">
                    <Td>
                      <div className="space-y-1">
                        <div className="font-medium text-ink">{category.name}</div>
                        {category.description && (
                          <div className="max-w-md text-xs text-ink-soft">{category.description}</div>
                        )}
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-ink-soft">
                      {category.key}
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-ink">{formatNumber(category.staffCount)}</span>
                        <AssignCategoryStaffButton
                          category={category}
                          allCategories={categories}
                          label="Manage"
                          className="rounded bg-canvas-alt px-1.5 py-0.5 text-[0.6875rem] font-medium text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-900"
                        />
                      </div>
                    </Td>
                    <Td>
                      <Badge tone={category.active ? "success" : "neutral"}>
                        {category.active ? "Active" : "Inactive"}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">{formatDate(category.updatedAt)}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <EditCategoryButton category={category} />
                        <AssignCategoryStaffButton
                          category={category}
                          allCategories={categories}
                        />
                        <DeleteCategoryButton category={category} />
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
