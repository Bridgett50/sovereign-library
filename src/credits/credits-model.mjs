// Credits_Model: pure image-credit records for the Credits panel and image captions.
// Reads only Tablet_Data and the Allow_List. No DOM.

import { resolveSource } from "../shared/sources.mjs";

export function getCredits(tabletData, allowList) {
  const images = tabletData && Array.isArray(tabletData.images) ? tabletData.images : [];
  return images
    .filter((img) => img && typeof img === "object")
    .map((img) => ({
      imageId: String(img.id ?? ""),
      file: String(img.file ?? ""),
      title: String(img.title ?? ""),
      credit: String(img.credit ?? ""),
      rightsStatus: String(img.rightsStatus ?? ""),
      role: img.role,
      extraCaption: typeof img.extraCaption === "string" ? img.extraCaption : null,
      source: resolveSource(allowList, img.sourceId),
    }));
}
