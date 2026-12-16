import {configureStore} from '@reduxjs/toolkit';
import authReducer from './authSlice';
import consultReducer from './consultSlice';
import {logout, setLogin} from './authSlice';
import {cancelAuthenticatedRequests, startAuthenticatedSession} from '../network/api';
import type {Middleware} from '@reduxjs/toolkit';

const sessionMiddleware: Middleware = () => next => action => {
  if (setLogin.match(action)) {
    startAuthenticatedSession(action.payload.accessToken);
  } else if (logout.match(action)) {
    cancelAuthenticatedRequests();
  }
  return next(action);
};

export const store = configureStore({
  reducer: {
    auth: authReducer,
    consult: consultReducer,
  },
  middleware: getDefaultMiddleware => getDefaultMiddleware().concat(sessionMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
