import { Alert, Box } from "@mui/material";

import { useNetworkSnapshot, useServiceStatus } from "../../api";
import PageHeader from "../../layout/PageHeader";
import { DashboardActions } from "./DashboardActions";
import { StatusBar } from "./status/StatusBar";
import { NetworkOverview } from "./topology/NetworkOverview";

/** Live RAN overview: xApp services, headline metrics and the network topology. */
export default function DashboardPage() {
  const snapshot = useNetworkSnapshot();
  const services = useServiceStatus();
  const refresh = () => {
    void snapshot.refetch();
    void services.refetch();
  };

  return (
    <>
      <PageHeader title="SE-RAN AISecOps Dashboard" actions={<DashboardActions />} />
      {snapshot.isError && !snapshot.data && (
        <Alert severity="error" sx={{ mt: 2 }}>
          Could not load network data: {snapshot.error.message}
        </Alert>
      )}
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          width: "100%",
          mt: "2em",
        }}
      >
        <StatusBar
          services={services.data}
          servicesLoading={services.isPending}
          timeSeries={snapshot.data?.timeSeries}
          onRefresh={refresh}
          refreshing={snapshot.isFetching}
        />
      </Box>
      <NetworkOverview network={snapshot.data?.network ?? {}} events={snapshot.data?.events} />
    </>
  );
}
