import {
  Children,
  cloneElement,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  ListChecks,
  MoreVertical,
  Search,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

type Element = ReactElement<{ children?: ReactNode; className?: string }>;
function elements(node: ReactNode): Element[] {
  return Children.toArray(node).filter((child): child is Element =>
    isValidElement<{ children?: ReactNode; className?: string }>(child),
  );
}
function text(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) =>
      isValidElement<{ children?: ReactNode }>(child)
        ? text(child.props.children)
        : typeof child === "string" || typeof child === "number"
          ? String(child)
          : "",
    )
    .join(" ");
}

/** Set when the API does the paging; the table then shows exactly the rows it is given. */
export type ServerPaging = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

export function DataTable({
  children,
  title,
  isLoading = false,
  server,
}: {
  children: Element;
  title: string;
  isLoading?: boolean;
  server?: ServerPaging;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<{ index: number; descending: boolean } | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [details, setDetails] = useState<Element | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [status, setStatus] = useState("All");
  const sections = elements(children.props.children);
  const header = sections.find((section) => section.type === "thead");
  const body = sections.find((section) => section.type === "tbody");
  const headerRow = elements(header?.props.children)[0];
  const headings = elements(headerRow?.props.children);
  const rows = elements(body?.props.children);
  const statusIndex = headings.findIndex((h) => /status|type/i.test(text(h.props.children)));
  const statuses =
    statusIndex >= 0
      ? [
          ...new Set(
            rows.map((row) => text(elements(row.props.children)[statusIndex]?.props.children)),
          ),
        ]
      : [];
  const filtered = rows
    .map((row, index) => ({ row, index }))
    .filter(
      ({ row }) =>
        text(row.props.children).toLowerCase().includes(query.toLowerCase()) &&
        (status === "All" ||
          text(elements(row.props.children)[statusIndex]?.props.children) === status),
    );
  if (sort)
    filtered.sort((a, b) => {
      const left = text(elements(a.row.props.children)[sort.index]?.props.children);
      const right = text(elements(b.row.props.children)[sort.index]?.props.children);
      const numeric = (value: string) => Number(value.replace(/RWF|[% ,]/g, ""));
      const comparison =
        left.trim() &&
        right.trim() &&
        Number.isFinite(numeric(left)) &&
        Number.isFinite(numeric(right))
          ? numeric(left) - numeric(right)
          : left.localeCompare(right);
      return sort.descending ? -comparison : comparison;
    });
  const pageSize = server?.pageSize ?? 10;
  const total = server?.total ?? filtered.length;
  const lastPage = Math.max(0, Math.ceil(total / pageSize) - 1);
  const currentPage = Math.min(server ? server.page - 1 : page, lastPage);
  const offset = currentPage * pageSize;
  const visible = server ? filtered : filtered.slice(offset, offset + pageSize);
  const goTo = (next: number) => {
    setSelected(new Set());
    if (server) server.onPageChange(next + 1);
    else setPage(next);
  };
  const allSelected = visible.length > 0 && visible.every(({ index }) => selected.has(index));
  return (
    <div className="data-table min-w-0">
      <div className="flex flex-wrap justify-between items-center gap-3 px-5 py-5 border-b border-border">
        <div className="flex items-center gap-2 text-title font-semibold tracking-title text-foreground">
          <ListChecks className="size-4 text-primary" />
          {title}
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-medium tracking-normal">
            {server?.total ?? rows.length}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label={`Search ${title}`}
              className="h-9 pl-8 w-48 text-xs"
              placeholder={server ? "Search this page" : "Search anything here"}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </div>
          {statuses.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFilterOpen(!filterOpen)}
              aria-expanded={filterOpen}
            >
              <Filter className="size-3.5" />
              Filter
            </Button>
          )}
        </div>
      </div>
      {filterOpen && (
        <div className="px-5 py-3 flex flex-wrap gap-2 border-b border-border">
          <Button
            variant={status === "All" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setStatus("All");
              setPage(0);
            }}
          >
            All
          </Button>
          {statuses.map((s) => (
            <Button
              key={s}
              variant={status === s ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setStatus(s);
                setPage(0);
              }}
            >
              {s}
            </Button>
          ))}
        </div>
      )}
      {/* relative: keeps absolutely positioned bits (sr-only labels) inside the scroll box. */}
      <div className="relative w-full overflow-x-auto">
        {cloneElement(
          children,
          {},
          <>
            {header &&
              cloneElement(
                header,
                {},
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      aria-label="Select visible rows"
                      checked={allSelected}
                      onChange={() =>
                        setSelected((previous) => {
                          const next = new Set(previous);
                          visible.forEach(({ index }) =>
                            allSelected ? next.delete(index) : next.add(index),
                          );
                          return next;
                        })
                      }
                    />
                  </th>
                  <th>No.</th>
                  {headings.map((h, i) =>
                    cloneElement(
                      h,
                      { key: i },
                      text(h.props.children) ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-auto p-0 gap-1.5 text-caption font-medium text-muted-foreground hover:bg-transparent"
                          onClick={() =>
                            setSort({
                              index: i,
                              descending: sort?.index === i ? !sort.descending : false,
                            })
                          }
                        >
                          {h.props.children}
                          {sort?.index === i ? (
                            sort.descending ? (
                              <ArrowDown className="size-3" />
                            ) : (
                              <ArrowUp className="size-3" />
                            )
                          ) : (
                            <ArrowUpDown className="size-3 opacity-50" />
                          )}
                        </Button>
                      ) : (
                        h.props.children
                      ),
                    ),
                  )}
                  <th>
                    <span className="sr-only">Row actions</span>
                  </th>
                </tr>,
              )}
            {body &&
              cloneElement(
                body,
                {},
                isLoading ? (
                  Array.from({ length: 5 }, (_, i) => (
                    <tr key={i}>
                      {Array.from({ length: headings.length + 3 }, (_, j) => (
                        <td key={j}>
                          <Skeleton className="h-4 w-16" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : visible.length ? (
                  visible.map(({ row, index }) =>
                    cloneElement(
                      row,
                      { key: row.key ?? index },
                      <>
                        <td onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={`Select row ${index + 1}`}
                            checked={selected.has(index)}
                            onChange={() =>
                              setSelected((previous) => {
                                const next = new Set(previous);
                                if (next.has(index)) next.delete(index);
                                else next.add(index);
                                return next;
                              })
                            }
                          />
                        </td>
                        <td className="text-muted-foreground">
                          {String(index + 1 + (server ? offset : 0)).padStart(2, "0")}
                        </td>
                        {elements(row.props.children).map((cell, i) =>
                          cloneElement(
                            cell,
                            { key: i },
                            i === 0 &&
                              /member|applicant/i.test(text(headings[i]?.props.children)) &&
                              !cell.props.className?.includes("flex") ? (
                              <span className="flex items-center gap-2.5">
                                <span className="size-7 rounded-full bg-secondary text-primary grid place-items-center shrink-0">
                                  <UserRound className="size-3.5" />
                                </span>
                                {cell.props.children}
                              </span>
                            ) : (
                              cell.props.children
                            ),
                          ),
                        )}
                        <td onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                aria-label={`Actions for row ${index + 1}`}
                              >
                                <MoreVertical className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => setDetails(row)}>
                                View details
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </>,
                    ),
                  )
                ) : (
                  <tr>
                    <td
                      colSpan={headings.length + 3}
                      className="text-center text-muted-foreground py-12"
                    >
                      No records found
                    </td>
                  </tr>
                ),
              )}
          </>,
        )}
      </div>
      <div className="flex items-center justify-between flex-wrap gap-3 border-t border-border px-5 py-4 text-caption text-muted-foreground">
        <span>
          Showing {visible.length ? offset + 1 : 0}–{offset + visible.length} of{" "}
          {server && !query && status === "All" ? total : filtered.length}
          {selected.size > 0 && ` · ${selected.size} selected`}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="size-7 rounded-lg"
            aria-label="Previous page"
            disabled={currentPage === 0}
            onClick={() => goTo(currentPage - 1)}
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-5 text-center">{currentPage + 1}</span>
          <Button
            variant="outline"
            size="icon"
            className="size-7 rounded-lg"
            aria-label="Next page"
            disabled={currentPage >= lastPage}
            onClick={() => goTo(currentPage + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <Dialog
        open={details !== null}
        onOpenChange={(open) => {
          if (!open) setDetails(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title} · Details</DialogTitle>
          </DialogHeader>
          <dl className="space-y-3">
            {details &&
              elements(details.props.children).map(
                (cell, i) =>
                  text(headings[i]?.props.children) && (
                    <div
                      key={i}
                      className="flex flex-wrap justify-between gap-3 border-b border-border pb-3 text-sm"
                    >
                      <dt className="text-muted-foreground">{text(headings[i]?.props.children)}</dt>
                      <dd className="text-foreground">{cell.props.children}</dd>
                    </div>
                  ),
              )}
          </dl>
        </DialogContent>
      </Dialog>
    </div>
  );
}
