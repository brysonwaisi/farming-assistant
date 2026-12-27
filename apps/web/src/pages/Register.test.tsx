import { describe, it, expect, vi, type Mock } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useLocation } from "react-router-dom";
import Register from "./Register";
import { signup } from "../redux/apiCalls";
import { renderWithProviders } from "../test/renderWithProviders";

vi.mock("../redux/apiCalls", () => ({
  signup: vi.fn(() => async () => ({ ok: true })),
}));

const LocationProbe = () => {
  const { pathname } = useLocation();
  return <div data-testid="path">{pathname}</div>;
};

describe("Register page", () => {
  it("submits the full form and moves on to login", async () => {
    renderWithProviders(
      <>
        <Register />
        <LocationProbe />
      </>,
      { route: "/register" },
    );

    await userEvent.type(screen.getByPlaceholderText("first name"), "Bry");
    await userEvent.type(screen.getByPlaceholderText("last name"), "Son");
    await userEvent.type(screen.getByPlaceholderText("username"), "bryson");
    await userEvent.type(screen.getByPlaceholderText("email"), "b@x.com");
    await userEvent.type(screen.getByPlaceholderText("password"), "test-password-1");
    await userEvent.type(screen.getByPlaceholderText("confirm password"), "test-password-1");
    await userEvent.click(screen.getByRole("button", { name: /create/i }));

    expect(signup).toHaveBeenCalledWith({
      name: "Bry",
      lastName: "Son",
      username: "bryson",
      email: "b@x.com",
      password: "test-password-1",
      confirmPassword: "test-password-1",
    });
    expect((signup as unknown as Mock).mock.calls).toHaveLength(1);
    expect(screen.getByTestId("path").textContent).toBe("/login");
  });

  it("stays on the form and shows the reason when signup fails", async () => {
    (signup as unknown as Mock).mockClear();
    (signup as unknown as Mock).mockImplementationOnce(
      () => async () => ({ ok: false, message: "Username or email already in use" }),
    );
    renderWithProviders(
      <>
        <Register />
        <LocationProbe />
      </>,
      { route: "/register" },
    );

    await userEvent.type(screen.getByPlaceholderText("username"), "bryson");
    await userEvent.type(screen.getByPlaceholderText("password"), "test-password-1");
    await userEvent.type(screen.getByPlaceholderText("confirm password"), "test-password-1");
    await userEvent.click(screen.getByRole("button", { name: /create/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/already in use/i);
    expect(screen.getByTestId("path").textContent).toBe("/register");
  });

  it("does not submit when the passwords differ", async () => {
    (signup as unknown as Mock).mockClear();
    renderWithProviders(<Register />, { route: "/register" });

    await userEvent.type(screen.getByPlaceholderText("password"), "test-password-1");
    await userEvent.type(screen.getByPlaceholderText("confirm password"), "something-else");
    await userEvent.click(screen.getByRole("button", { name: /create/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/do not match/i);
    expect(signup).not.toHaveBeenCalled();
  });
});
