import { Badge } from "@/components/ui/badge";
import type { EnquiryStatus, ProductStatus } from "@/lib/types";

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  if (status === "published") {
    return <Badge variant="success">Published</Badge>;
  }
  return <Badge variant="muted">Draft</Badge>;
}

export function EnquiryStatusBadge({ status }: { status: EnquiryStatus }) {
  switch (status) {
    case "new":
      return <Badge variant="info">New</Badge>;
    case "contacted":
      return <Badge variant="warning">Contacted</Badge>;
    case "closed":
      return <Badge variant="success">Completed</Badge>;
  }
}

export function VisibilityBadge({ visible }: { visible: boolean }) {
  return visible ? (
    <Badge variant="success">Visible</Badge>
  ) : (
    <Badge variant="muted">Hidden</Badge>
  );
}
