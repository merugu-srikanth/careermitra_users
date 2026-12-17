import ResumeBuilder from "@/components/resume/ResumeBuilder";

// A resume is private to its owner — keep it out of search engines.
export const metadata = {
  title: "Resume Builder - Career Mitra",
  description: "Build and download your resume with Career Mitra.",
  robots: { index: false, follow: false },
};

export default async function ResumeBuilderPage({ params }) {
  const { id } = await params;
  return <ResumeBuilder id={id} />;
}
