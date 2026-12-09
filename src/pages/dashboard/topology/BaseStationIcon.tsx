import { useState } from "react";
import { Box, useTheme } from "@mui/material";

import type { BaseStation, NetworkEvent } from "../../../api";
import { formatTimestamp } from "../../../shared/utils/time";
import bsIcon from "./assets/bs.png";
import { bsStatusLabel, eventsForUe, everyOtherDegree, isDisconnected } from "./topology";
import { UeIcon } from "./UeIcon";

interface BaseStationIconProps {
  bsId: string;
  bs: BaseStation;
  cellEvents: NetworkEvent[];
  onUeClick: (ueId: string) => void;
}

/** A base station with its UEs arranged in a circle around it. */
export function BaseStationIcon({ bsId, bs, cellEvents, onUeClick }: BaseStationIconProps) {
  const c = useTheme().custom;
  const [hovered, setHovered] = useState(false);
  // While a UE is hovered, its own card replaces the base station's.
  const [ueHovered, setUeHovered] = useState(false);
  const ues = bs.ue ?? {};
  const ueIds = Object.keys(ues);
  const faded = isDisconnected(bs);

  return (
    <Box
      data-testid={`bs-${bsId}`}
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        position: "relative",
        minWidth: 80,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setUeHovered(false);
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: faded ? 0.5 : 1,
        }}
      >
        <Box component="img" src={bsIcon} alt="" sx={{ width: 50, height: 50 }} />
        <Box
          sx={{
            maxWidth: { xs: 40, sm: 70 },
            fontSize: { xs: "0.7rem", sm: "0.75rem" },
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            textAlign: "center",
            color: c.textTitle,
            fontWeight: 500,
          }}
        >
          {bsId}
        </Box>
      </Box>

      {hovered && !ueHovered && (
        <Box
          sx={{
            position: "absolute",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            minWidth: 375,
            maxWidth: 600,
            maxHeight: 320,
            overflowY: "auto",
            p: 2,
            borderRadius: 2,
            background: c.bgSubtle,
            color: c.textPrimary,
            border: `1px solid ${c.border}`,
            boxShadow: c.shadowPopover,
            transform: "translate(50%, 35%)",
            zIndex: 1001,
            pointerEvents: "none",
            "& p": { m: 0, py: "2px" },
          }}
        >
          <p>
            <strong>Base Station ID</strong>: {bsId}
          </p>
          <p>
            <strong>MCC</strong>: {bs.mcc}
          </p>
          <p>
            <strong>MNC</strong>: {bs.mnc}
          </p>
          <p>
            <strong>TAC</strong>: {bs.tac}
          </p>
          <p>
            <strong>Report Period</strong>: {bs.report_period}ms
          </p>
          <p>
            <strong>Status</strong>: {bsStatusLabel(bs.status)}
          </p>
          <p>
            <strong>Time Created</strong>: {formatTimestamp(bs.timestamp, "")}
          </p>
        </Box>
      )}

      <Box
        sx={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          width: 200,
          height: 200,
          borderRadius: "50%",
        }}
      >
        {ueIds.map((ueId, index) => {
          const angle = everyOtherDegree(index, ueIds.length);
          const rad = (angle * Math.PI) / 180;
          return (
            <Box
              key={ueId}
              sx={{
                position: "absolute",
                top: `calc(36% + ${70 * Math.sin(rad)}px)`,
                left: `calc(36% + ${60 * Math.cos(rad)}px)`,
                width: 50,
                height: 50,
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                borderRadius: "50%",
                transition: "top 0.5s ease, left 0.5s ease",
              }}
            >
              <UeIcon
                ueId={ueId}
                ue={ues[ueId]}
                events={eventsForUe(cellEvents, ueId)}
                angle={angle}
                faded={faded}
                onHoverChange={setUeHovered}
                onClick={() => {
                  setHovered(false);
                  onUeClick(ueId);
                }}
              />
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
