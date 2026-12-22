"use client";
import { useRouter } from "next/navigation";
import { bulkAction } from "@/app/actions/admin";
import { RESOURCES } from "@/lib/admin/resources";
import { Act } from "./action";
export function DeleteRecord({
  resource,
  id,
  name,
  status,
}: {
  resource: string;
  id: string;
  name: string;
  status: string;
}) {
  const router = useRouter(),
    arch = RESOURCES[resource].statuses?.includes("archived");
  return (
    <>
      {arch && (
        <Act
          done={status === "archived" ? "Restored as draft" : "Archived"}
          run={() =>
            bulkAction(resource, [id], `status:${status === "archived" ? "draft" : "archived"}`).then((r) => ({
              ...r,
              message: r.ok ? undefined : r.message,
            }))
          }
        >
          {status === "archived" ? "Restore" : "Archive"}
        </Act>
      )}
      <Act
        danger
        done="Deleted"
        confirm={`Delete “${name}” for good? This cannot be undone. Archiving hides it and keeps the record.`}
        run={async () => {
          const r = await bulkAction(resource, [id], "delete");
          if (r.ok) router.push(`/admin/${resource}/`);
          return { ...r, message: r.ok ? undefined : r.message };
        }}
      >
        Delete
      </Act>
    </>
  );
}
