import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WIDGET_IDS, WIDGETS } from "@/lib/widgets/registry";
import WidgetGalleryPage from "./page";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/dev/widgets", () => {
  it("renders all eight widgets under their titles outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    render(<WidgetGalleryPage />);
    for (const id of WIDGET_IDS) {
      expect(screen.getByRole("group", { name: WIDGETS[id].title })).toBeInTheDocument();
    }
    expect(screen.getAllByRole("group")).toHaveLength(8);
  });

  it("is a 404 in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => WidgetGalleryPage()).toThrow(expect.objectContaining({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" }));
  });
});
