/**
 * LedgerLens — Freelance Cash Runway & Tax Reserve Engine
 * Pure ES2022 Module Architecture (Zero Build Step / GitHub Pages Ready)
 */

// --- Pure Logic & Helper Engine ---
export function calculateTaxReserve(invoices, defaultTaxRate = 0.30) {
  let totalTax = 0;
  invoices.forEach(inv => {
    const rate = inv.taxRateOverride !== undefined ? inv.taxRateOverride : defaultTaxRate;
    const amt = parseFloat(inv.amount) || 0;
    totalTax += amt * rate;
  });
  return Math.round(totalTax * 100) / 100;
}

export function calculateRunway(cashBalance, monthlyBurn, invoices, delayDays = 30) {
  const burn = parseFloat(monthlyBurn) || 1;
  const currentCash = parseFloat(cashBalance) || 0;
  const taxNeeded = calculateTaxReserve(invoices);
  const netCash = Math.max(0, currentCash - taxNeeded);
  
  const safeRunwayMonths = Math.round((netCash / burn) * 10) / 10;
  
  // Projected 12-Month Timeline simulation
  const monthlyProjection = [];
  let runningNominal = currentCash;
  let runningRisk = currentCash;
  
  const today = new Date();
  
  for (let m = 0; m < 12; m++) {
    const mDate = new Date(today.getFullYear(), today.getMonth() + m, 1);
    const monthName = mDate.toLocaleString('default', { month: 'short' });
    
    // Sum receivables landing in this month
    let nominalReceivables = 0;
    let delayedReceivables = 0;
    
    invoices.forEach(inv => {
      if (inv.status === 'paid') return; // Paid invoices already in cash balance
      const due = new Date(inv.dueDate);
      const amt = parseFloat(inv.amount) || 0;
      
      // Nominal due month
      if (due.getFullYear() === mDate.getFullYear() && due.getMonth() === mDate.getMonth()) {
        nominalReceivables += amt;
      }
      
      // Delayed due month
      const delayedDue = new Date(due.getTime() + delayDays * 86400000);
      if (delayedDue.getFullYear() === mDate.getFullYear() && delayedDue.getMonth() === mDate.getMonth()) {
        delayedReceivables += amt;
      }
    });
    
    runningNominal = runningNominal - burn + nominalReceivables;
    runningRisk = runningRisk - burn + delayedReceivables;
    
    monthlyProjection.push({
      month: monthName,
      nominal: Math.round(runningNominal),
      risk: Math.round(runningRisk)
    });
  }
  
  // Calculate risk runway months (when risk balance hits <= tax reserve or zero)
  let riskMonths = 0;
  for (let i = 0; i < monthlyProjection.length; i++) {
    if (monthlyProjection[i].risk <= taxNeeded) break;
    riskMonths++;
  }
  
  return {
    netCash,
    taxNeeded,
    safeRunwayMonths,
    riskRunwayMonths: riskMonths,
    monthlyProjection
  };
}

export function exportToCSV(invoices) {
  const headers = ['ID', 'Client', 'Amount', 'IssueDate', 'DueDate', 'Status'];
  const rows = invoices.map(i => [
    i.id,
    `"${(i.client || '').replace(/"/g, '""')}"`,
    i.amount,
    i.issueDate,
    i.dueDate,
    i.status
  ]);
  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

export function parseFromCSV(csvText) {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return [];
  const results = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
    if (parts.length >= 6) {
      results.push({
        id: parts[0].trim(),
        client: parts[1].replace(/^"|"$/g, '').replace(/""/g, '"').trim(),
        amount: parseFloat(parts[2]) || 0,
        issueDate: parts[3].trim(),
        dueDate: parts[4].trim(),
        status: parts[5].trim()
      });
    }
  }
  return results;
}

export const PRESETS = {
  baseline: {
    cashBalance: 18500,
    monthlyBurn: 4200,
    taxRate: 30,
    delayBuffer: 30,
    invoices: [
      { id: 'inv-101', client: 'Acme Software', amount: 6500, issueDate: '2025-02-01', dueDate: '2025-03-01', status: 'pending' },
      { id: 'inv-102', client: 'Nexus Brand Co', amount: 4200, issueDate: '2025-01-15', dueDate: '2025-02-15', status: 'paid' },
      { id: 'inv-103', client: 'Vanguard Design', amount: 8900, issueDate: '2025-02-10', dueDate: '2025-03-25', status: 'pending' }
    ]
  },
  'dry-spell': {
    cashBalance: 8200,
    monthlyBurn: 4500,
    taxRate: 28,
    delayBuffer: 60,
    invoices: [
      { id: 'inv-201', client: 'Starlight Retail', amount: 2100, issueDate: '2025-01-05', dueDate: '2025-02-05', status: 'overdue' }
    ]
  },
  enterprise: {
    cashBalance: 32000,
    monthlyBurn: 5000,
    taxRate: 32,
    delayBuffer: 30,
    invoices: [
      { id: 'inv-301', client: 'Global Enterprise Tech', amount: 28000, issueDate: '2025-02-15', dueDate: '2025-04-15', status: 'pending' },
      { id: 'inv-302', client: 'Apex Media', amount: 9500, issueDate: '2025-02-20', dueDate: '2025-03-20', status: 'pending' }
    ]
  },
  'tax-surge': {
    cashBalance: 22000,
    monthlyBurn: 4000,
    taxRate: 35,
    delayBuffer: 30,
    invoices: [
      { id: 'inv-401', client: 'Horizon Digital', amount: 15000, issueDate: '2025-01-10', dueDate: '2025-02-28', status: 'paid' },
      { id: 'inv-402', client: 'Quantum Labs', amount: 12000, issueDate: '2025-02-01', dueDate: '2025-03-15', status: 'pending' }
    ]
  }
};

// --- Browser App Controller ---
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    let state = {
      cashBalance: 18500,
      monthlyBurn: 4200,
      taxRate: 30,
      delayBuffer: 30,
      invoices: [...PRESETS.baseline.invoices],
      filter: 'all'
    };

    // Element Queries
    const inputCash = document.getElementById('input-cash-balance');
    const inputBurn = document.getElementById('input-monthly-burn');
    const inputTax = document.getElementById('input-tax-rate');
    const sliderTax = document.getElementById('slider-tax-rate');
    const selectLateRisk = document.getElementById('select-late-risk');
    
    const kpiNetCash = document.getElementById('kpi-net-cash');
    const kpiTaxReserve = document.getElementById('kpi-tax-reserve');
    const kpiSafeRunway = document.getElementById('kpi-safe-runway');
    const kpiRiskRunway = document.getElementById('kpi-risk-runway');
    
    const tbody = document.getElementById('ledger-tbody');
    const invoiceForm = document.getElementById('invoice-form');
    const btnAddToggle = document.getElementById('btn-add-invoice-toggle');
    const btnCancelForm = document.getElementById('btn-cancel-form');
    const formInvoiceId = document.getElementById('form-invoice-id');
    const formClient = document.getElementById('form-client');
    const formAmount = document.getElementById('form-amount');
    const formIssueDate = document.getElementById('form-issue-date');
    const formDueDate = document.getElementById('form-due-date');
    const formStatus = document.getElementById('form-status');
    
    const presetToggleBtn = document.getElementById('btn-preset-toggle');
    const presetDropdown = document.getElementById('preset-dropdown');
    const btnShareUrl = document.getElementById('btn-share-url');
    const btnExportCSV = document.getElementById('btn-export-csv');
    const btnExportJSON = document.getElementById('btn-export-json');
    const importFileInput = document.getElementById('import-file-input');
    const btnResetData = document.getElementById('btn-reset-data');
    const taxCalendarContent = document.getElementById('tax-calendar-content');
    
    const canvas = document.getElementById('runway-chart');
    const tooltip = document.getElementById('chart-tooltip');
    const ctx = canvas.getContext('2d');

    // Load Initial State from LocalStorage or Hash
    function init() {
      if (window.location.hash.startsWith('#state=')) {
        try {
          const parsed = JSON.parse(decodeURIComponent(window.location.hash.substring(7)));
          if (parsed && parsed.invoices) state = parsed;
        } catch (e) { console.error('Failed state hash load', e); }
      } else {
        const saved = localStorage.getItem('ledgerlens_state');
        if (saved) {
          try { state = JSON.parse(saved); } catch (e) {}
        }
      }
      syncInputsFromState();
      render();
    }

    function syncInputsFromState() {
      inputCash.value = state.cashBalance;
      inputBurn.value = state.monthlyBurn;
      inputTax.value = state.taxRate;
      sliderTax.value = state.taxRate;
      selectLateRisk.value = state.delayBuffer;
    }

    function saveState() {
      localStorage.setItem('ledgerlens_state', JSON.stringify(state));
    }

    function render() {
      // Calculate metrics
      const taxRateDec = state.taxRate / 100;
      const runwayResults = calculateRunway(state.cashBalance, state.monthlyBurn, state.invoices, state.delayBuffer);
      
      // KPI Updates
      kpiNetCash.textContent = `$${runwayResults.netCash.toLocaleString()}`;
      kpiTaxReserve.textContent = `$${runwayResults.taxNeeded.toLocaleString()}`;
      kpiSafeRunway.textContent = `${runwayResults.safeRunwayMonths} Mos`;
      kpiRiskRunway.textContent = `${runwayResults.riskRunwayMonths} Mos`;
      
      renderLedgerTable();
      renderChart(runwayResults);
      renderTaxCalendar(runwayResults.taxNeeded);
      saveState();
    }

    function renderLedgerTable() {
      tbody.innerHTML = '';
      const taxRateDec = state.taxRate / 100;
      
      const filtered = state.invoices.filter(inv => {
        if (state.filter === 'all') return true;
        return inv.status === state.filter;
      });

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 24px; color: #777;">No invoices match current filter.</td></tr>`;
        return;
      }

      filtered.forEach(inv => {
        const tr = document.createElement('tr');
        const taxHold = Math.round((parseFloat(inv.amount) || 0) * taxRateDec);
        let badgeClass = 'badge-pending';
        if (inv.status === 'paid') badgeClass = 'badge-paid';
        if (inv.status === 'overdue') badgeClass = 'badge-overdue';
        
        tr.innerHTML = `
          <td><strong>${inv.client}</strong></td>
          <td>$${(parseFloat(inv.amount) || 0).toLocaleString()}</td>
          <td>${inv.issueDate}</td>
          <td>${inv.dueDate}</td>
          <td>$${taxHold.toLocaleString()} (${state.taxRate}%)</td>
          <td><span class="badge ${badgeClass}">${inv.status}</span></td>
          <td class="text-right">
            <button class="btn-icon btn-edit" data-id="${inv.id}">Edit</button>
            <button class="btn-icon btn-del" data-id="${inv.id}" style="color: var(--accent-red);">Delete</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    }

    function renderChart(runwayResults) {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);
      
      const projections = runwayResults.monthlyProjection;
      const padding = { top: 40, right: 30, bottom: 40, left: 70 };
      const graphW = width - padding.left - padding.right;
      const graphH = height - padding.top - padding.bottom;
      
      // Find max value for Y-axis scaling
      let maxVal = Math.max(...projections.map(p => Math.max(p.nominal, p.risk)), runwayResults.taxNeeded, 10000);
      maxVal = Math.ceil(maxVal / 5000) * 5000;
      
      // Draw Y-axis grid & labels
      ctx.strokeStyle = '#E2E0D8';
      ctx.fillStyle = '#777777';
      ctx.font = '11px -apple-system, sans-serif';
      ctx.textAlign = 'right';
      
      const steps = 5;
      for (let i = 0; i <= steps; i++) {
        const yVal = (maxVal / steps) * i;
        const y = height - padding.bottom - (yVal / maxVal) * graphH;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
        ctx.fillText(`$${Math.round(yVal / 1000)}k`, padding.left - 10, y + 4);
      }
      
      // Draw X-axis month labels
      const stepX = graphW / (projections.length - 1);
      ctx.textAlign = 'center';
      projections.forEach((p, idx) => {
        const x = padding.left + idx * stepX;
        ctx.fillText(p.month, x, height - 15);
      });
      
      // Draw Tax Threshold Line (Red Dashed)
      const taxY = height - padding.bottom - (runwayResults.taxNeeded / maxVal) * graphH;
      ctx.beginPath();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#D9381E';
      ctx.lineWidth = 2;
      ctx.moveTo(padding.left, taxY);
      ctx.lineTo(width - padding.right, taxY);
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Draw Delayed Risk Line (Amber Dashed)
      ctx.beginPath();
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      projections.forEach((p, idx) => {
        const x = padding.left + idx * stepX;
        const y = height - padding.bottom - (Math.max(0, p.risk) / maxVal) * graphH;
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Draw Nominal Line (Blue Solid)
      ctx.beginPath();
      ctx.strokeStyle = '#004B87';
      ctx.lineWidth = 3;
      projections.forEach((p, idx) => {
        const x = padding.left + idx * stepX;
        const y = height - padding.bottom - (Math.max(0, p.nominal) / maxVal) * graphH;
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      
      // Draw Nodes
      projections.forEach((p, idx) => {
        const x = padding.left + idx * stepX;
        const yNom = height - padding.bottom - (Math.max(0, p.nominal) / maxVal) * graphH;
        ctx.fillStyle = '#004B87';
        ctx.fillRect(x - 4, yNom - 4, 8, 8);
      });
    }

    function renderTaxCalendar(taxNeeded) {
      const today = new Date();
      const currentYear = today.getFullYear();
      const quarters = [
        { q: 'Q1', due: `Apr 15, ${currentYear}` },
        { q: 'Q2', due: `Jun 15, ${currentYear}` },
        { q: 'Q3', due: `Sep 15, ${currentYear}` },
        { q: 'Q4', due: `Jan 15, ${currentYear + 1}` }
      ];
      
      taxCalendarContent.innerHTML = `
        <div style="font-size: 0.9rem; line-height: 1.6;">
          <p>Estimated total tax reserve needed for un-filing: <strong style="color: var(--accent-red);">$${taxNeeded.toLocaleString()}</strong></p>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 12px;">
            ${quarters.map(q => `
              <div style="border: 1px solid var(--border-color); padding: 8px; background: var(--bg-color);">
                <strong style="display:block; font-size: 0.75rem;">${q.q} ESTIMATED DEADLINE</strong>
                <span style="font-size: 0.85rem; color: var(--text-muted);">${q.due}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // Event Listeners for Base Inputs
    inputCash.addEventListener('input', (e) => { state.cashBalance = parseFloat(e.target.value) || 0; render(); });
    inputBurn.addEventListener('input', (e) => { state.monthlyBurn = parseFloat(e.target.value) || 1; render(); });
    
    sliderTax.addEventListener('input', (e) => {
      state.taxRate = parseInt(e.target.value, 10);
      inputTax.value = state.taxRate;
      render();
    });
    inputTax.addEventListener('input', (e) => {
      state.taxRate = parseInt(e.target.value, 10) || 0;
      sliderTax.value = state.taxRate;
      render();
    });
    selectLateRisk.addEventListener('change', (e) => {
      state.delayBuffer = parseInt(e.target.value, 10);
      render();
    });

    // Ledger Table Click Delegations (Edit / Delete)
    tbody.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.btn-edit');
      const delBtn = e.target.closest('.btn-del');
      
      if (delBtn) {
        const id = delBtn.dataset.id;
        state.invoices = state.invoices.filter(i => i.id !== id);
        render();
      } else if (editBtn) {
        const id = editBtn.dataset.id;
        const inv = state.invoices.find(i => i.id === id);
        if (inv) {
          formInvoiceId.value = inv.id;
          formClient.value = inv.client;
          formAmount.value = inv.amount;
          formIssueDate.value = inv.issueDate;
          formDueDate.value = inv.dueDate;
          formStatus.value = inv.status;
          invoiceForm.classList.remove('hidden');
          formClient.focus();
        }
      }
    });

    // Filter Buttons
    document.querySelectorAll('.btn-filter').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.btn-filter').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        state.filter = e.target.dataset.filter;
        renderLedgerTable();
      });
    });

    // Add / Edit Form Handling
    btnAddToggle.addEventListener('click', () => {
      formInvoiceId.value = '';
      invoiceForm.reset();
      const todayStr = new Date().toISOString().split('T')[0];
      formIssueDate.value = todayStr;
      const dueStr = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
      formDueDate.value = dueStr;
      invoiceForm.classList.toggle('hidden');
      if (!invoiceForm.classList.contains('hidden')) formClient.focus();
    });

    btnCancelForm.addEventListener('click', () => {
      invoiceForm.classList.add('hidden');
    });

    invoiceForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = formInvoiceId.value || `inv-${Date.now()}`;
      const existingIdx = state.invoices.findIndex(i => i.id === id);
      const newInv = {
        id,
        client: formClient.value.trim(),
        amount: parseFloat(formAmount.value) || 0,
        issueDate: formIssueDate.value,
        dueDate: formDueDate.value,
        status: formStatus.value
      };

      if (existingIdx >= 0) {
        state.invoices[existingIdx] = newInv;
      } else {
        state.invoices.push(newInv);
      }
      
      invoiceForm.classList.add('hidden');
      render();
    });

    // Presets Dropdown
    presetToggleBtn.addEventListener('click', () => {
      presetDropdown.classList.toggle('hidden');
    });

    document.querySelectorAll('.preset-opt').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const presetKey = e.target.dataset.preset;
        if (PRESETS[presetKey]) {
          const p = PRESETS[presetKey];
          state.cashBalance = p.cashBalance;
          state.monthlyBurn = p.monthlyBurn;
          state.taxRate = p.taxRate;
          state.delayBuffer = p.delayBuffer;
          state.invoices = JSON.parse(JSON.stringify(p.invoices));
          syncInputsFromState();
          render();
        }
        presetDropdown.classList.add('hidden');
      });
    });

    // Global Exports / Imports / Sharing
    btnExportCSV.addEventListener('click', () => {
      const csv = exportToCSV(state.invoices);
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ledgerlens-invoices-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    });

    btnExportJSON.addEventListener('click', () => {
      const jsonStr = JSON.stringify(state, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ledgerlens-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
    });

    importFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target.result;
          if (file.name.endsWith('.csv')) {
            const parsedInvoices = parseFromCSV(content);
            if (parsedInvoices.length > 0) state.invoices = parsedInvoices;
          } else {
            const parsed = JSON.parse(content);
            if (parsed && parsed.invoices) state = parsed;
          }
          syncInputsFromState();
          render();
        } catch (err) {
          alert('Error parsing file: ' + err.message);
        }
      };
      reader.readAsText(file);
    });

    btnShareUrl.addEventListener('click', () => {
      const stateHash = '#state=' + encodeURIComponent(JSON.stringify(state));
      window.history.replaceState(null, '', stateHash);
      navigator.clipboard.writeText(window.location.href);
      alert('Shareable URL with state copied to clipboard!');
    });

    btnResetData.addEventListener('click', () => {
      if (confirm('Reset LedgerLens to baseline initial state?')) {
        state = JSON.parse(JSON.stringify(PRESETS.baseline));
        syncInputsFromState();
        render();
      }
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        btnAddToggle.click();
      } else if (e.altKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        btnExportCSV.click();
      } else if (e.altKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        presetToggleBtn.click();
      } else if (e.key === 'Escape') {
        invoiceForm.classList.add('hidden');
        presetDropdown.classList.add('hidden');
      }
    });

    init();
  });
}