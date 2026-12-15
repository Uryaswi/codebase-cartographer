import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ActionForm, Feedback } from "@/components/action-form";

describe("Feedback", () => {
  it("shows an error with field-specific details as an alert", () => {
    render(
      <Feedback
        state={{
          error: "The snapshot is not valid.",
          fieldErrors: [{ field: "schema", message: "Bad" }],
        }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The snapshot is not valid.");
    expect(screen.getByRole("alert")).toHaveTextContent("schema: Bad");
  });

  it("shows a success message as a status", () => {
    render(<Feedback state={{ message: "Uploaded 3 commits." }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Uploaded 3 commits.");
  });

  it("renders nothing for the initial state", () => {
    const { container } = render(<Feedback state={{}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("ActionForm", () => {
  it("renders its fields and a labelled submit button", () => {
    render(
      <ActionForm action={async () => ({})} submitLabel="Create">
        <label>
          Name <input name="name" />
        </label>
      </ActionForm>,
    );
    expect(screen.getByRole("button", { name: "Create" })).toBeEnabled();
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
  });
});
