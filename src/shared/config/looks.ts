import { configManager } from "./index";
import type { TailSpecificConfig } from "@/types";

interface Look {
  id: string;
  name: string;
  tailId: string;
  config: TailSpecificConfig;
}
interface Library {
  looks: Look[];
  selected?: string;
}
const key = "cursora_saved_looks_v1";

export function library(): Library {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "{}");
    if (Array.isArray(data?.looks))
      return {
        selected: data.selected,
        looks: data.looks.filter(
          (item: Look) =>
            item &&
            typeof item.id === "string" &&
            typeof item.name === "string" &&
            typeof item.tailId === "string" &&
            typeof item.config?.themeId === "string" &&
            [
              item.config.sizeMultiplier,
              item.config.lengthMultiplier,
              item.config.opacityMultiplier,
            ].every(Number.isFinite),
        ),
      };
  } catch {
    /* A damaged library must not prevent Settings from opening. */
  }
  return { looks: [] };
}

export function saveLook(name: string, renameId?: string) {
  const data = library();
  const label = name.trim();
  if (
    !label ||
    label.length > 48 ||
    data.looks.some(
      (item) => item.id !== renameId && item.name.toLowerCase() === label.toLowerCase(),
    )
  )
    return;
  if (renameId) {
    const look = data.looks.find((item) => item.id === renameId);
    if (!look) return;
    look.name = label;
  } else {
    const tailId = configManager.getState().activeTailId;
    data.selected = crypto.randomUUID();
    data.looks.push({
      id: data.selected,
      name: label,
      tailId,
      config: configManager.getTailConfig(tailId),
    });
  }
  localStorage.setItem(key, JSON.stringify(data));
  return renameId ?? data.selected;
}

export function removeLook(id: string) {
  const data = library();
  data.looks = data.looks.filter((item) => item.id !== id);
  if (data.selected === id) delete data.selected;
  localStorage.setItem(key, JSON.stringify(data));
}

export function applyLook(id?: string) {
  const data = library();
  if (!data.looks.length) return false;
  const next = (data.looks.findIndex((item) => item.id === data.selected) + 1) % data.looks.length;
  const look = id === undefined ? data.looks[next] : data.looks.find((item) => item.id === id);
  if (!look) return false;
  const config = configManager.getState();
  config.activeTailId = look.tailId;
  config.tailConfigs[look.tailId] = look.config;
  configManager.applyExternalConfig(config);
  data.selected = look.id;
  localStorage.setItem(key, JSON.stringify(data));
  return true;
}
