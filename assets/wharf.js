(() => {
  'use strict';
  const form = document.getElementById('wh-form');
  const el = id => document.getElementById('wh-' + id);
  const write = (id, value) => { el(id).textContent = value; };
  const inputs = [...form.querySelectorAll('input')];
  const buttons = [...document.querySelectorAll('[data-case]')];
  const money = n => (n < 0 ? '−' : '') + 'A$' + Math.abs(n).toLocaleString('en-AU', {
    minimumFractionDigits: 1, maximumFractionDigits: 1
  }) + 'm';
  const percent = n => n == null ? 'N/A' : (100 * n).toFixed(2) + '%';
  const cases = {
    base: [{}, 'Start with two quarters of managed earnings, annualised. Gaming is included.'],
    zero: [{managed: 0}, 'No existing earnings credited. Owner costs and the operator fee continue. This tests the cost of losing all trading support until a separate non-gaming cash flow can be verified.'],
    cash: [{loan: 0}, 'Pay out existing lenders with equity alone. Check how much more aligned equity a majority would require.'],
    high: [{price: 1200, works: 496.35}, 'Increase the sellers’ price and test the earlier completion estimate as a stress case.'],
    half: [{uplift: 50}, 'Add A$49m of annual cash after settlement. Loan capacity stays tied to base cash.'],
    full: [{uplift: 100}, 'Add A$98m of annual cash after settlement. Every proposed income stream must deliver in full.']
  };
  let csv;

  function calculate(p) {
    const uses = p.price + p.payout + p.works + p.costs;
    const pledge = p.aligned + p.property + p.publicShare;
    const cash = p.managed - p.fee - p.owner;
    const r = p.rate / 100;
    const factor = r === 0 ? 1 / p.term : r / -Math.expm1(-p.term * Math.log1p(r));
    const capacity = Math.max(0, cash) / (p.cover * factor);
    const loan = Math.min(uses, capacity, p.loan);
    const service = loan * factor;
    const equity = uses - loan;
    const upliftCash = p.uplift * 98 / 100;
    const residual = cash + upliftCash - service;
    const extra = Math.max(0, equity * p.yieldTarget / 100 - residual);
    const gap = equity - pledge;
    // With excess subscriptions, assume proportional scaling back to the required amount.
    const votes = equity ? p.aligned / Math.max(equity, pledge) : null;
    return {uses, pledge, cash, capacity, loan, service, equity, upliftCash, residual, extra, gap,
      votes, ratio: service ? cash / service : null, yield: equity ? residual / equity : null,
      evidenced: 0, unfunded: uses};
  }

  function render(key) {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.case === key));
    write('scenario', cases[key]?.[1] || 'Custom inputs. All funding amounts are hypothetical targets.');
    const bad = inputs.find(i => !i.validity.valid);
    el('export').disabled = !!bad;
    el('output').hidden = !!bad;
    if (bad) {
      write('status', bad.labels[0].textContent + ' needs a value from ' + bad.min + ' to ' + bad.max +
        (bad.step === '1' ? ' in whole years.' : '.'));
      return;
    }
    const p = Object.fromEntries(inputs.map(i => [i.name, i.valueAsNumber]));
    const m = calculate(p);
    write('status', Math.abs(m.gap) < 1e-8 ? 'Targets balance' :
      money(Math.abs(m.gap)) + (m.gap > 0 ? ' target gap' : ' above target'));
    el('bar').style.width = (m.uses ? Math.min(100, 100 * (m.loan + m.pledge) / m.uses) : 0) + '%';
    for (const id of ['uses','equity','pledge','capacity','loan','cash','service','extra','unfunded']) {
      write(id, money(m[id]));
    }
    write('votes', percent(m.votes));
    write('ratio', m.ratio == null ? 'No loan' : m.ratio.toFixed(2) + '×');
    write('yield', percent(m.yield));
    const notes = [];
    if (m.loan < p.loan) notes.push('Loan reduced to fit coverage or total cost.');
    if (m.gap < -1e-8) notes.push('Excess equity scaled back proportionally.');
    if (m.votes != null && m.votes < .51) {
      notes.push('For 51%, replace or fill ' + money(.51 * m.equity - m.votes * m.equity) + ' with aligned equity.');
    }
    notes.push(m.residual < 0 ? money(-m.residual) + ' annual cash deficit.' :
      money(m.residual) + ' annually after debt service.');
    notes.push('New income included here is ' + money(m.upliftCash) + '.');
    write('note', notes.join(' '));
    const rows = [['Scenario', key || 'custom', 'Illustration only. No funds secured.'],
      ['Input', 'Value', 'Unit']];
    const units = {rate:'%', term:'years', cover:'times', yieldTarget:'%', uplift:'%'};
    for (const i of inputs) rows.push([i.labels[0].textContent, p[i.name], units[i.name] || 'AUD millions']);
    rows.push(['Result','Value','Unit']);
    for (const [id, value] of Object.entries(m)) {
      const label = el(id)?.previousElementSibling?.textContent || ({
        gap:'Target gap (negative means excess)', residual:'Cash after debt service',
        upliftCash:'Incremental annual cash', evidenced:'Documented commitments'
      })[id];
      const fraction = id === 'votes' || id === 'yield';
      rows.push([label, value == null ? 'N/A' : (value * (fraction ? 100 : 1)).toFixed(6),
        fraction ? '%' : id === 'ratio' ? 'times' : 'AUD millions']);
    }
    csv = rows.map(row => row.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n');
  }
  function choose(key) {
    const overrides = cases[key][0];
    for (const i of inputs) i.value = overrides[i.name] ?? i.defaultValue;
    render(key);
  }
  form.addEventListener('input', () => render());
  form.addEventListener('reset', e => { e.preventDefault(); choose('base'); });
  form.addEventListener('submit', e => e.preventDefault());
  for (const b of buttons) b.addEventListener('click', () => choose(b.dataset.case));
  el('export').addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], {type:'text/csv;charset=utf-8'}));
    link.download = '500-queens-wharf-acquisition.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  });
  choose('base');
})();
