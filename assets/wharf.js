// All cash figures are in millions of Australian dollars except the nightly room rate.
function wharfModel(v) {
  const hotel = v.rooms * 365 * (v.occupancy / 100) * v.price * (v.margin / 100) / 1e6;
  const cash = hotel + v.venues + v.parking - v.costs;
  function scenario(rate, available) {
    const r = rate / 100;
    const factor = v.term ? r / (1 - Math.pow(1 + r, -v.term)) : r;
    const service = v.debt * factor;
    const target = service * v.cover;
    const capacity = Math.max(0, available) / (factor * v.cover);
    return {
      cash: available, service, target, ratio: available / service,
      balance: available - target, capacity, paydown: Math.max(0, v.debt - capacity)
    };
  }
  return {
    hotel, base: scenario(v.rate, cash),
    later: scenario(v.rate, cash + v.future), stress: scenario(v.rate + 2, cash)
  };
}

if (typeof module !== 'undefined') module.exports = wharfModel;
if (typeof document !== 'undefined') {
  const el = id => document.getElementById('wh-' + id);
  const form = el('form');
  const money = n => 'A$' + n.toLocaleString('en-AU', {
    minimumFractionDigits: 1, maximumFractionDigits: n !== 0 && Math.abs(n) < 0.1 ? 6 : 1
  }) + 'm';
  const ratio = n => n.toFixed(2) + '×';
  const gap = n => Math.abs(n) < 1e-9 ? 'on target' :
    money(Math.abs(n)) + (n < 0 ? ' short of target' : ' above target');
  function update() {
    const valid = form.checkValidity();
    el('output').hidden = !valid;
    el('export').disabled = !valid;
    if (!valid) {
      const input = form.querySelector('input:invalid');
      el('status').textContent = input.labels[0].textContent + ' · ' + input.validationMessage;
      return;
    }
    const v = Object.fromEntries([...new FormData(form)].map(([k, n]) => [k, Number(n)]));
    const model = wharfModel(v);
    const {base, later, stress} = model;
    el('status').textContent = 'Day one · ' + gap(base.balance);
    el('bar').style.width = Math.max(0, Math.min(100, 100 * base.cash / base.target)) + '%';
    el('hotel').textContent = money(model.hotel);
    for (const key of ['cash', 'service', 'target', 'capacity', 'paydown']) {
      el(key).textContent = money(base[key]);
    }
    el('ratio').textContent = ratio(base.ratio) + ' / ' + v.cover + '×';
    el('later').textContent = 'With future ventures · ' + money(later.cash) + ' a year, ' +
      ratio(later.ratio) + ' coverage, ' + gap(later.balance) + '.';
    el('stress').textContent = 'At ' + Number((v.rate + 2).toFixed(6)) + '% on day one · ' +
      ratio(stress.ratio) + ' coverage, ' + gap(stress.balance) + '.';
    el('term').textContent = v.term ? 'Equal annual payments repay principal over ' + v.term + ' years.' :
      'Interest only leaves ' + money(v.debt) + ' due at maturity.';
    return {v, model};
  }

  function download() {
    const result = update();
    if (!result) return;
    const {v, model} = result;
    const rows = [['500 Queens - illustrative inputs', 'Value']];
    for (const [key, value] of Object.entries(v)) {
      const label = key === 'term' ? 'Years (0 means interest only)' :
        form.elements.namedItem(key).labels[0].firstChild.textContent;
      rows.push([label, value]);
    }
    rows.push(['Room contribution (A$m)', model.hotel], [],
      ['Scenario (A$m except ratio)', 'Available', 'Payment', 'Target', 'DSCR', 'Surplus or deficit to target', 'Debt capacity', 'Paydown']);
    for (const [name, row] of [['Day one', model.base], ['With ventures', model.later], ['Rate +2 points', model.stress]]) {
      rows.push([name, ...['cash','service','target','ratio','balance','capacity','paydown'].map(k => row[k].toFixed(6))]);
    }
    const csv = rows.map(row => row.map(cell => '"' + String(cell).replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], {type: 'text/csv;charset=utf-8'}));
    a.download = '500-queens-wharf-scenario.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  form.addEventListener('input', update);
  form.addEventListener('reset', () => requestAnimationFrame(update));
  form.addEventListener('submit', e => e.preventDefault());
  el('export').addEventListener('click', download);
  update();
}
