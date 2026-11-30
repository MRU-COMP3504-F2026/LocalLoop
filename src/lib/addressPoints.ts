import { mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { rememberPoint, rememberedPoints, type PlacePoint } from "@/lib/nearby";

const filePath = path.join(process.cwd(), "data", "address-points.json");

export function loadAddressPoints() {
  try {
    const saved = JSON.parse(readFileSync(filePath, "utf8")) as Record<string, PlacePoint>;
    for (const [address, point] of Object.entries(saved)) {
      if (!point || !Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) continue;
      rememberPoint(address, point);
    }
  } catch {
    // nothing saved yet
  }
}

export function saveAddressPoints() {
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(rememberedPoints()));
}
