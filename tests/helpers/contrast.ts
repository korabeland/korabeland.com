import type { Locator } from "@playwright/test";

/**
 * How far one colour of each element stands out from the nearest ground painted
 * behind it, as a WCAG contrast ratio.
 */
export const contrastWithGround = (
  elements: Locator,
  property: "fill" | "background-color",
  pseudo?: "::before",
) =>
  elements.evaluateAll(
    (all, { property, pseudo }) => {
      const channels = (color: string) =>
        (color.match(/[\d.]+/g) ?? []).map(Number);
      const luminance = (color: string) => {
        const [r, g, b] = channels(color).map((channel) => {
          const c = channel / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const clear = (color: string) => channels(color)[3] === 0;
      const ground = (element: Element | null): string => {
        if (!element) return "rgb(255, 255, 255)";
        const { backgroundColor } = getComputedStyle(element);
        return clear(backgroundColor)
          ? ground(element.parentElement)
          : backgroundColor;
      };
      return all.map((element) => {
        const behind = ground(element);
        const color = getComputedStyle(element, pseudo).getPropertyValue(
          property,
        );
        const [dark, light] = [clear(color) ? behind : color, behind]
          .map(luminance)
          .sort((a, b) => a - b);
        return (light + 0.05) / (dark + 0.05);
      });
    },
    { property, pseudo },
  );
