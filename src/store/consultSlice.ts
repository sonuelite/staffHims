import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import type {QueuePatient} from '../screens/doctor/queue/QueueScreen';
import {logout} from './authSlice';

interface ConsultState {
  selectedPatient: QueuePatient | null;
}

const initialState: ConsultState = {
  selectedPatient: null,
};

const consultSlice = createSlice({
  name: 'consult',
  initialState,
  reducers: {
    setSelectedPatient: (
      state,
      action: PayloadAction<QueuePatient>,
    ) => {
      state.selectedPatient = action.payload;
    },

    clearSelectedPatient: state => {
      state.selectedPatient = null;
    },
  },
  extraReducers: builder => {
    builder.addCase(logout, () => initialState);
  },
});

export const {setSelectedPatient, clearSelectedPatient} =
  consultSlice.actions;

export default consultSlice.reducer;
