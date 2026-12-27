import { createListenerMiddleware, isAnyOf } from "@reduxjs/toolkit";
import { addProduct, updateQuantity, removeProduct, clearCart } from "./cartRedux";
import type { CartState } from "./cartRedux";
import type { UserState } from "./userRedux";
import { syncCart } from "./apiCalls";

// Push every local cart change to the signed-in user's server cart, wherever in
// the app it happens. The server copy is what gets restored on the next page
// load, so a change that isn't pushed (an add from a product page, the clear
// after checkout) would be undone by a refresh.
//
// `setCart` is deliberately not matched: it applies the server's copy locally.
const cartSync = createListenerMiddleware();

cartSync.startListening({
  matcher: isAnyOf(addProduct, updateQuantity, removeProduct, clearCart),
  effect: (_action, api) => {
    const state = api.getState() as { user: UserState; cart: CartState };
    const userId = state.user.currentUser?._id;
    if (userId) {
      syncCart(userId, state.cart.products);
    }
  },
});

export const cartSyncMiddleware = cartSync.middleware;
