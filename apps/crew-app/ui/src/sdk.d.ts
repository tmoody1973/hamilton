// Kiro Crew provides these modules at runtime (they are not installed). Only what this page uses.
declare module "@kirocrew/app-sdk" {
  export function useAppApi(): { get<T = unknown>(path: string): Promise<T> };
}
declare module "@kirocrew/app-sdk/ui" {
  import type { ReactNode } from "react";
  export function PageHeader(p: { title: string; subtitle?: string }): ReactNode;
  export function Card(p: { children?: ReactNode; className?: string }): ReactNode;
  export function CardTitle(p: { children?: ReactNode }): ReactNode;
  export function StatCard(p: { label: string; value: ReactNode; accent?: boolean }): ReactNode;
  export function Badge(p: { children?: ReactNode }): ReactNode;
  export function EmptyState(p: { title: string; description?: string }): ReactNode;
}
