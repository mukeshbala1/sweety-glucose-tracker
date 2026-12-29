import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import { getTodayDateString } from '../lib/glucose';

const SelectedDateContext = createContext(null);

export function SelectedDateProvider({ children }) {
  const { user } = useAuth();
  const timeZone = user?.timezone || import.meta.env.VITE_APP_TIMEZONE || '';

  const [today, setToday] = useState(() =>
    user?.today || getTodayDateString(new Date(), timeZone),
  );
  const [selectedDate, setSelectedDateState] = useState(() =>
    user?.today || getTodayDateString(new Date(), timeZone),
  );
  const [dataVersion, setDataVersion] = useState(0);

  const prevTodayRef = useRef(today);
  const selectedDateRef = useRef(selectedDate);
  selectedDateRef.current = selectedDate;

  const syncRollover = useCallback(
    (nextToday) => {
      const previousToday = prevTodayRef.current;
      if (!nextToday || nextToday === previousToday) return;

      prevTodayRef.current = nextToday;
      setToday(nextToday);

      // Advance automatically ONLY if user was viewing "today"; preserve historical selections
      if (selectedDateRef.current === previousToday) {
        setSelectedDateState(nextToday);
      }
    },
    [],
  );

  // Sync whenever authenticated user timezone / server today arrives without rolling backward
  // if the browser clock has already crossed midnight past a stale user.today snapshot.
  useEffect(() => {
    const serverToday = user?.today || getTodayDateString(new Date(), timeZone);
    if (serverToday && serverToday > prevTodayRef.current) {
      syncRollover(serverToday);
    }
  }, [user?.today, timeZone, syncRollover]);

  // Check for midnight rollover every 30s and when tab regains visibility
  useEffect(() => {
    const checkDate = () => {
      const current = getTodayDateString(new Date(), timeZone);
      syncRollover(current);
    };

    const intervalId = window.setInterval(checkDate, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDate();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [timeZone, syncRollover]);

  const setSelectedDate = useCallback(
    (nextDate) => {
      if (!nextDate || !/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return;
      const currentToday = prevTodayRef.current;
      setSelectedDateState(nextDate > currentToday ? currentToday : nextDate);
    },
    [],
  );

  const notifyDataChanged = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const value = useMemo(
    () => ({
      timeZone,
      today,
      selectedDate,
      setSelectedDate,
      dataVersion,
      notifyDataChanged,
    }),
    [timeZone, today, selectedDate, setSelectedDate, dataVersion, notifyDataChanged],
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
