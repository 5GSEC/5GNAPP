import { BrowserRouter } from "react-router-dom";
import { Box } from "@mui/material";

import { AppProviders } from "./AppProviders";
import Chatbot from "./layout/Chatbot";
import MenuNavBar from "./layout/MenuNavBar";
import AppRoutes from "./routes";

/** Sidebar, the routed page, and the chatbot that floats over every page. */
export default function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <Box sx={{ display: "flex", minHeight: "120vh" }}>
          <MenuNavBar />
          <Box component="main" sx={{ flex: 1, p: "20px" }}>
            <AppRoutes />
            <Chatbot />
          </Box>
        </Box>
      </BrowserRouter>
    </AppProviders>
  );
}
