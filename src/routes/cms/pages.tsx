import { Link } from "react-router-dom";
import { ExternalLink, Pencil } from "lucide-react";
import { ErrorState } from "@/components/ui";
import { getPage } from "@/lib/data/content";
import { formatDateTime } from "@/lib/format";
import { STATIC_PAGES } from "@/lib/site";
import { useAsync } from "@/lib/useAsync";
import { btnSecondary, PageHeader, TableWrap, td, th } from "./kit";

export function CmsPages() {
  const pages = useAsync("cms:pages", () => Promise.all(STATIC_PAGES.map((p) => getPage(p.slug))));
  return (
    <>
      <PageHeader
        title="Pages"
        description="About, legal and company pages linked from the footer."
      />
      {pages.error ? (
        <ErrorState onRetry={pages.reload} />
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={th}>Page</th>
              <th className={th}>Address</th>
              <th className={th}>Last updated</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody>
            {STATIC_PAGES.map((p, i) => {
              const page = pages.data?.[i];
              return (
                <tr key={p.slug}>
                  <td className={`${td} font-semibold`}>{page?.title ?? p.title}</td>
                  <td className={`${td} text-muted-foreground`}>/page/{p.slug}</td>
                  <td className={`${td} text-xs text-muted-foreground`}>
                    {pages.loading ? (
                      "…"
                    ) : page ? (
                      formatDateTime(page.updatedAt)
                    ) : (
                      <span className="text-breaking">Not written yet</span>
                    )}
                  </td>
                  <td className={`${td} text-right whitespace-nowrap`}>
                    <a
                      href={`/page/${p.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className={`${btnSecondary} !px-2 !py-1 mr-2`}
                      aria-label="View"
                    >
                      <ExternalLink size={14} />
                    </a>
                    <Link to={`/cms/pages/${p.slug}`} className={`${btnSecondary} !px-3 !py-1`}>
                      <Pencil size={14} /> Edit
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
