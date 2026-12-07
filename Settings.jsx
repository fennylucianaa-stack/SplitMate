export default function Settings({ data, onResetTx, onResetPeople }) {
  return (
    <div className="page">
      <h2>Settings</h2>
      <div className="card pad">
        <b>Storage</b>
        <p className="muted">Your bills are saved in this browser only (localStorage). They do not sync to other devices, and clearing browser data will remove them.</p>
        <small>{data.transactions.length} saved bills · {data.people.length} saved participants</small>
      </div>
      <button className="btn ghost danger" onClick={onResetTx}>Reset all transactions</button>
      <button className="btn ghost" onClick={onResetPeople}>Clear saved participants</button>
    </div>
  );
}
