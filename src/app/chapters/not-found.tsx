import type { Metadata } from "next";
import { NotFoundBody } from "@/components/book/not-found-body";
import { NOT_FOUND_METADATA } from "@/lib/metadata";

export const metadata: Metadata = NOT_FOUND_METADATA;

export default function ChaptersNotFound() {
  return (
    <div className="page-settle">
      <NotFoundBody />
    </div>
  );
}
