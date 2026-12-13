import { Toast } from "@heroui/react";
import { createRootRoute, Outlet } from "@tanstack/react-router";

import { AppShell } from "../features/migration/components/app-shell";
import { MigrationProvider } from "../features/migration/context";
import { ThemeProvider } from "../features/theme/theme-provider";
import "../index.css";

function RootComponent() {
  return (
    <ThemeProvider>
      <MigrationProvider>
        <AppShell>
          <Outlet />
        </AppShell>
      </MigrationProvider>
      <Toast.Provider placement="bottom end" width={340} />
    </ThemeProvider>
  );
}

export const Route = createRootRoute({ component: RootComponent });
