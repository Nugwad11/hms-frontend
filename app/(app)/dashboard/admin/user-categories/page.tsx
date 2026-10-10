import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/page-header";
import { EmptyState, Panel, PanelHeader, Td, Th } from "@/components/ui/panel";
import { formatDate, formatNumber } from "@/lib/format";
import { serverApiFetch } from "@/lib/api-server";

interface UserCategoryRecord {
  id: string;
  name: string;
  key: string;
  description: string | null;
  active: boolean;
  sortOrder: number;
  staffCount: number;
  createdAt: string;
  updatedAt: string;
}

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
          <Link href="/dashboard/admin/user-categories" className={buttonClasses("primary", "sm")}>
            Add category
          </Link>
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
            description={query ? `No category matches “${query}”.` : "No user categories have been created for this facility yet."}
            action={
              <Link href="/dashboard/admin/user-categories" className={buttonClasses("primary", "sm")}>
                Refresh
              </Link>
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
                    <Td className="whitespace-nowrap text-ink-soft">{category.key}</Td>
                    <Td className="whitespace-nowrap text-ink-soft">{formatNumber(category.staffCount)}</Td>
                    <Td>
                      <Badge tone={category.active ? "success" : "neutral"}>
                        {category.active ? "Active" : "Inactive"}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-soft">{formatDate(category.updatedAt)}</Td>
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
