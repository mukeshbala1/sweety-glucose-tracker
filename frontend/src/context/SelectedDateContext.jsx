import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { getTodayDateString } from '../lib/glucose';

const SelectedDateContext = createContext(null);

export function SelectedDateProvider({ children }) {
  const today = useMemo(() => getTodayDateString(), []);
  const [selectedDate, setSelectedDateState] = useState(today);
  const [dataVersion, setDataVersion] = useState(0);

  const setSelectedDate = useCallback(
    (nextDate) => {
      if (!nextDate || !/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return;
      // Never allow navigating past today
      setSelectedDateState(nextDate > today ? today : nextDate);
    },
    [today],
  );

  const notifyDataChanged = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const value = useMemo(
    () => ({
      today,
      selectedDate,
      setSelectedDate,
      dataVersion,
      notifyDataChanged,
    }),
    [today, selectedDate, setSelectedDate, dataVersion, notifyDataChanged],
  );

  return <SelectedDateContext.Provider value={value}>{children}</SelectedDateContext.Provider>;
}

export function useSelectedDate() {
  const ctx = useContext(SelectedDateContext);
  if (!ctx) {
    throw new Error('useSelectedDate must be used inside <SelectedDateProvider>.');
  }
  return ctx;
}
