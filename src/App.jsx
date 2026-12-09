/******************************************************
 * App.js  – 5GNAPP application shell (providers + layout)
 ******************************************************/

import React from "react";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";

import Chatbot from "./layout/Chatbot";
import { BsIconProvider } from "./pages/dashboard/topology/BaseStation";
import MenuNavBar from "./layout/MenuNavBar";
import AppRoutes from "./routes";
import { AnalysisProvider } from "./pages/issues/analysis/AnalysisProvider";
import { ColorModeProvider } from "./theme/ColorModeContext";
import { createQueryClient } from "./api";

const queryClient = createQueryClient();

/* Layout shell: sidebar, routed page content and the chatbot. Colors follow
   the theme via tokens / CSS variables, so the shell needs no mode checks. */
function AppShell() {
  return (
    <div className="container" style={{ display: "flex" }}>
      <MenuNavBar />
      <div className="content" style={{ flex: 1 }}>
        <AppRoutes />
        <Chatbot />
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ColorModeProvider>
        <AnalysisProvider>
          <BsIconProvider>
            <BrowserRouter>
              <AppShell />
            </BrowserRouter>
          </BsIconProvider>
        </AnalysisProvider>
      </ColorModeProvider>
    </QueryClientProvider>
  );
}

export default App;
