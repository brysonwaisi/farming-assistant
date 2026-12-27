import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { configureStore } from "@reduxjs/toolkit";
import cartReducer, { addProduct, clearCart, setCart } from "./cartRedux";
import userReducer, { loginSuccess, logout, type User } from "./userRedux";
import { cartSyncMiddleware } from "./cartSync";
import { syncCart } from "./apiCalls";

vi.mock("./apiCalls", () => ({ syncCart: vi.fn() }));

const sync = syncCart as unknown as Mock;

const makeStore = () =>
  configureStore({
    reducer: { user: userReducer, cart: cartReducer },
    middleware: (getDefault) => getDefault().prepend(cartSyncMiddleware),
  });

const tomato = { _id: "p1", price: 100, quantity: 2, type: "organic" };

beforeEach(() => {
  sync.mockReset();
});

describe("cart sync middleware", () => {
  it("pushes the updated cart to the server for a signed-in user", () => {
    const store = makeStore();
    store.dispatch(loginSuccess({ _id: "u1", username: "b" } as User));
    store.dispatch(addProduct(tomato));

    expect(sync).toHaveBeenCalledTimes(1);
    expect(sync).toHaveBeenCalledWith("u1", [expect.objectContaining({ _id: "p1", quantity: 2 })]);
  });

  it("pushes the empty cart after it is cleared (e.g. on checkout)", () => {
    const store = makeStore();
    store.dispatch(loginSuccess({ _id: "u1", username: "b" } as User));
    store.dispatch(addProduct(tomato));
    store.dispatch(clearCart());

    expect(sync).toHaveBeenLastCalledWith("u1", []);
  });

  it("does not sync a guest cart", () => {
    const store = makeStore();
    store.dispatch(addProduct(tomato));
    expect(sync).not.toHaveBeenCalled();
  });

  it("does not echo the server's own copy back, or wipe it on logout", () => {
    const store = makeStore();
    store.dispatch(loginSuccess({ _id: "u1", username: "b" } as User));
    store.dispatch(setCart({ products: [tomato] }));
    expect(sync).not.toHaveBeenCalled();

    store.dispatch(logout());
    store.dispatch(clearCart());
    expect(sync).not.toHaveBeenCalled();
  });
});
