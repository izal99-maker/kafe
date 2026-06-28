import { Outlet } from "react-router";
import { Sidebar } from "./Sidebar";
import { c } from "./colors";

export function Layout() {
  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        background: c.pageBg,
        overflow: "hidden",
      }}
    >
      <Sidebar />
      <main
        style={{
          flex: 1,
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        <Outlet />
      </main>
    </div>
  );
}
