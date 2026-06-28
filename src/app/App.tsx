import { RouterProvider } from "react-router";
import { router } from "./routes";
import { AppProvider } from "./store/appStore";

export default function App() {
  return (
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  );
}
