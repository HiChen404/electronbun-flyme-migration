import { Alert } from "@heroui/react";
import type { ReactNode } from "react";

import { useMigration } from "../context";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const { error, state } = useMigration();
  const problem = error || state?.problem;

  return (
    <div className="flex h-full overflow-hidden bg-background text-foreground">
      <Sidebar />
      <main className="app-scroll min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1400px] px-8 pt-6 pb-16">
          {problem ? (
            <Alert className="mb-5" status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>{problem}</Alert.Title>
              </Alert.Content>
            </Alert>
          ) : null}
          {children}
        </div>
      </main>
    </div>
  );
}
