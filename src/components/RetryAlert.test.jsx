import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import RetryAlert from "./RetryAlert";

describe("RetryAlert", () => {
  it("shows the error and calls the retry action", () => {
    const onRetry = vi.fn();
    render(<RetryAlert message="Could not load records" onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Could not load records");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("renders nothing when there is no error", () => {
    const { container } = render(<RetryAlert onRetry={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
