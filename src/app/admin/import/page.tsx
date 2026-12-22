import { rollbackImport } from "@/app/actions/admin";
import { Act } from "@/components/dash/action";
import { Importer } from "@/components/dash/importer";
import { Card, Head, Pill } from "@/components/dash/kit";
import { ENTITIES } from "@/lib/admin/import";
import { requireAdmin } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { userDb } from "@/lib/supabase/server";
export const metadata = { title: "Import and Export" };
export default async function P() {
  await requireAdmin();
  const db = await userDb(),
    [{ data: h }, { data: c }] = await Promise.all([
      db.from("import_history").select("*").order("created_at", { ascending: false }).limit(30),
      db.from("categories").select("name").order("name"),
    ]);
  return (
    <>
      <Head title="Import and Export" sub="Add thousands of records from a spreadsheet, or download what you have." />
      <div className="max-w-5xl space-y-5">
        <Importer cats={[...new Set((c ?? []).map((x) => x.name))]} />
        <Card title="Import history">
          {h?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    {["Date", "File", "Type", "Added", "Updated", "Skipped", "Failed", "Status", ""].map((x) => (
                      <th key={x} className="py-2 pr-4 font-medium">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {h.map((x) => (
                    <tr key={x.id} className="border-t border-border">
                      <td className="py-2.5 pr-4 whitespace-nowrap">
                        {fmtDate(x.created_at, { month: "short", day: "numeric" })}
                      </td>
                      <td className="max-w-56 truncate pr-4">{x.filename}</td>
                      <td className="pr-4">{ENTITIES[x.entity]?.label}</td>
                      <td className="pr-4">{x.inserted}</td>
                      <td className="pr-4">{x.updated}</td>
                      <td className="pr-4">{x.skipped}</td>
                      <td className="pr-4">{x.failed}</td>
                      <td className="pr-4">
                        <Pill s={x.status} />
                      </td>
                      <td className="flex gap-2 py-1.5">
                        {x.failed > 0 && (
                          <a className="btn btn-outline !min-h-9 !px-3" href={`/api/admin/export/?errors=${x.id}`}>
                            Failed rows
                          </a>
                        )}
                        {x.status !== "rolled_back" && x.inserted + x.updated > 0 && (
                          <Act
                            small
                            danger
                            confirm={`Undo this import? ${x.inserted} added records will be deleted and ${x.updated} updated records will go back to how they were. Later edits to them will be lost.`}
                            run={rollbackImport.bind(null, x.id)}
                          >
                            Undo
                          </Act>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No imports yet.</p>
          )}
        </Card>
      </div>
    </>
  );
}
