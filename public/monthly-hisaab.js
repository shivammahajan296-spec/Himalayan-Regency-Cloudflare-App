// Monthly Hisaab is a separate editable register. Day Book closing carry remains calculated from Day Book data.
(() => {
  const expenseNames=['Staff Salary','Electricity Bill','Laundry Bill','Wi-Fi Bill','TV Bill','Garbage Bill','Food Bill','Plumber','Electrician'];
  let selectedYear=2026,selectedMonth=0;
  const html=value=>clean(value);
  const periodFor=(year,month)=>periodFromStart(year,month);
  const monthItems=key=>data.monthlyHisaab?.[key]||[];
  const closingCarry=period=>Number(data.periodOpenings?.[period.key]||0)+data.entries.filter(entry=>entry.date>=period.start&&entry.date<=period.end).reduce((sum,entry)=>sum+(entry.type==='incoming'?Number(entry.amount):-Number(entry.amount)),0);
  const additionalTotal=key=>monthItems(key).reduce((sum,item)=>sum+Number(item.amount||0),0);

  function addPage(){
    if(document.getElementById('hisaab'))return;
    const nav=document.createElement('button');nav.className='nav';nav.dataset.page='hisaab';nav.innerHTML='<span>₹</span> Monthly Hisaab';
    const reportNav=document.querySelector('#sidenav [data-page="reports"]');reportNav.before(nav);
    const section=document.createElement('section');section.id='hisaab';section.className='view';section.innerHTML='<div class="panel hisaab-toolbar"><div class="hisaab-toolbar-copy"><h3>Annual Monthly Hisaab</h3><p>Select any accounting month to edit its additional expenses and review the final balance.</p></div><div class="field"><label>Hisaab year</label><select id="hisaabYear"></select></div></div><div class="hisaab-month-grid" id="hisaabMonthGrid"></div><div class="panel hisaab-sheet"><div class="hisaab-sheet-head"><div class="hisaab-brand"><img src="himalayan-regency-logo.jpg" alt="The Himalayan Regency"><div><h2>THE HIMALAYAN REGENCY</h2><p id="hisaabSheetTitle"></p></div></div><div class="hisaab-period-pill" id="hisaabPeriod"></div></div><div class="hisaab-summary"><div><span>Day Book Closing Carry</span><strong id="hisaabClosing"></strong></div><div><span>Total Additional Expenses</span><strong id="hisaabExpenses"></strong></div><div class="final"><span>Final Balance</span><strong id="hisaabBalance"></strong></div></div><div class="hisaab-ledger-wrap"><div class="tablewrap"><table class="hisaab-ledger"><thead><tr><th>Particulars</th><th>Amount</th><th>Action</th></tr></thead><tbody id="hisaabRows"></tbody><tfoot><tr><td>Total Additional Expenses</td><td id="hisaabLedgerTotal"></td><td></td></tr></tfoot></table></div><div class="hisaab-add-row"><span class="hisaab-save-note">Edits save automatically to Cloudflare.</span><button class="btn secondary" type="button" id="addHisaabExpense">+ Add Expense</button></div></div></div>';
    document.querySelector('main').insertBefore(section,document.getElementById('import'));
    const yearSelect=document.getElementById('hisaabYear');for(let year=2024;year<=2035;year++)yearSelect.insertAdjacentHTML('beforeend','<option value="'+year+'">'+year+'</option>');yearSelect.value=selectedYear;
    nav.addEventListener('click',()=>openPage());
    yearSelect.addEventListener('change',()=>{selectedYear=Number(yearSelect.value);selectedMonth=0;renderHisaab()});
    document.getElementById('hisaabMonthGrid').addEventListener('click',event=>{const card=event.target.closest('[data-hisaab-month]');if(!card)return;selectedMonth=Number(card.dataset.hisaabMonth);renderHisaab();document.querySelector('.hisaab-sheet').scrollIntoView({behavior:'smooth',block:'start'})});
    document.getElementById('addHisaabExpense').addEventListener('click',()=>{const period=periodFor(selectedYear,selectedMonth);data.monthlyHisaab??={};data.monthlyHisaab[period.key]??=[];data.monthlyHisaab[period.key].push({id:uid(),label:'New Expense',amount:0});save();requestAnimationFrame(()=>document.querySelector('#hisaabRows tr:last-child input')?.select())});
    section.addEventListener('change',event=>{const input=event.target.closest('[data-hisaab-id]');if(!input)return;const period=periodFor(selectedYear,selectedMonth),item=monthItems(period.key).find(row=>row.id===input.dataset.hisaabId);if(!item)return;if(input.dataset.hisaabField==='amount')item.amount=Math.max(0,Number(input.value)||0);else item.label=input.value.trim()||'Untitled Expense';save()});
    section.addEventListener('click',event=>{const remove=event.target.closest('[data-remove-hisaab]');if(!remove)return;const period=periodFor(selectedYear,selectedMonth);if(!confirm('Remove this monthly expense?'))return;data.monthlyHisaab[period.key]=monthItems(period.key).filter(item=>item.id!==remove.dataset.removeHisaab);save()});
  }
  function openPage(){
    document.querySelectorAll('.view').forEach(view=>view.classList.toggle('active',view.id==='hisaab'));
    document.querySelectorAll('[data-page]').forEach(button=>button.classList.toggle('active',button.dataset.page==='hisaab'));
    document.getElementById('title').textContent='Monthly Hisaab';document.getElementById('subtitle').textContent='Monthly closing carry, additional expenses and final balance.';renderHisaab();
  }
  function renderHisaab(){
    if(!document.getElementById('hisaab'))return;data.monthlyHisaab??={};
    const cards=[];for(let month=0;month<12;month++){const period=periodFor(selectedYear,month),carry=closingCarry(period),expenses=additionalTotal(period.key),balance=carry-expenses;cards.push('<button class="hisaab-month-card '+(month===selectedMonth?'active':'')+'" type="button" data-hisaab-month="'+month+'"><span class="month-name">'+period.name.replace(' '+selectedYear,'')+'</span><span class="month-expense">Expenses<b>'+money(expenses)+'</b></span><span class="month-period">'+html(period.label)+'</span><strong class="month-balance '+(balance<0?'negative':'')+'">'+money(balance)+'</strong></button>')}
    document.getElementById('hisaabMonthGrid').innerHTML=cards.join('');
    const period=periodFor(selectedYear,selectedMonth),carry=closingCarry(period),items=monthItems(period.key),expenses=additionalTotal(period.key),balance=carry-expenses;
    document.getElementById('hisaabSheetTitle').textContent='FINAL HISAAB — '+period.name.toUpperCase();document.getElementById('hisaabPeriod').textContent=period.label;document.getElementById('hisaabClosing').textContent=money(carry);document.getElementById('hisaabExpenses').textContent=money(expenses);document.getElementById('hisaabLedgerTotal').textContent=money(expenses);const balanceNode=document.getElementById('hisaabBalance');balanceNode.textContent=money(balance);balanceNode.className=balance<0?'negative':'positive';
    const shown=items.length?items:expenseNames.map((label,index)=>({id:'template-'+index,label,amount:0,template:true}));document.getElementById('hisaabRows').innerHTML=shown.map(item=>'<tr><td><input type="text" maxlength="300" value="'+html(item.label)+'" '+(item.template?'data-hisaab-template="true"':'data-hisaab-id="'+html(item.id)+'"')+' data-hisaab-field="label" aria-label="Expense name"></td><td><input type="number" min="0" max="10000000000" step="0.01" value="'+Number(item.amount||0)+'" '+(item.template?'data-hisaab-template="true"':'data-hisaab-id="'+html(item.id)+'"')+' data-hisaab-field="amount" aria-label="Expense amount"></td><td>'+(item.template?'':'<button class="remove-hisaab" type="button" data-remove-hisaab="'+html(item.id)+'">Remove</button>')+'</td></tr>').join('');
    if(!items.length){document.querySelectorAll('[data-hisaab-template]').forEach(input=>input.addEventListener('change',()=>{data.monthlyHisaab[period.key]=expenseNames.map((label,index)=>({id:uid()+'-'+index,label,amount:0}));const created=data.monthlyHisaab[period.key][Number(input.closest('tr').rowIndex)-1];if(input.dataset.hisaabField==='amount')created.amount=Math.max(0,Number(input.value)||0);else created.label=input.value.trim()||created.label;save()}))}
  }
  const previousRender=render;render=function(){previousRender();renderHisaab()};
  const previousLoad=loadCloud;loadCloud=async function(){const result=await previousLoad();data.monthlyHisaab??={};renderHisaab();return result};
  const previousPage=page;page=function(name){if(name==='hisaab')return openPage();previousPage(name);document.getElementById('subtitle').textContent='Your hotel accounts, organized in one place.'};
  addPage();renderHisaab();
})();
