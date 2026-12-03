import { useState, useEffect } from 'react';
import './StatusJog.css';

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function StatusJog() {
  const now = useClock();
  const days = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
  const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  const day = days[now.getDay()];
  const date = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  const time = now.toLocaleTimeString('en-GB', { hour12: false });

  return (
    <div className="status-jog">
      <p className="status-jog-date">{day}</p>
      <p className="status-jog-time">{date} --- {time}</p>
    </div>
  );
}
