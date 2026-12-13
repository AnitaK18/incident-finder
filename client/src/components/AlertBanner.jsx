export default function AlertBanner({ alert }) {
  const time = new Date(alert.receivedAt).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="alert">
      <div className="alert-head">Алерт: {alert.source}, {time}</div>
      <p>{alert.text}</p>
    </div>
  );
}
