import type { Metadata } from "next";
import { AdminPortal } from "./AdminPortal";

export const metadata: Metadata = {
  title: "Administrative Portal | MindBridge",
};

export default function AdminPage() {
  return <AdminPortal />;
}
