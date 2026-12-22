import { JobForm } from "@/components/dash/job-form";
import { Head } from "@/components/dash/kit";
import { requireUser } from "@/lib/auth";
export const metadata = { title: "Post a Job" };
export default async function P() {
  await requireUser("/dashboard/submit-job/");
  return (
    <>
      <Head title="Post a Job" sub="Free for jobs in Greater Katy. Listing the pay brings more applicants." />
      <JobForm />
    </>
  );
}
