const HOLIDAYS = new Set([]);
const MAKEUP = new Set([]);
const DEPT_SCHEDULE = {
  'ceo辦公室': { workDays: new Set([1,2,3,4,5]), stdH: 8, free: true, compLeave: true },
  '業務開發部': { workDays: new Set([1,2,3,4,5]), stdH: 8, compLeave: true },
  '研發部': { workDays: new Set([1,2,3,4]), stdH: 10, compLeave: true },
  '交易部': { workDays: new Set([1,2,3,4,5]), stdH: 8, compLeave: false },
};
function getSched(d) { return DEPT_SCHEDULE[d] || { workDays: new Set([1,2,3,4,5]), stdH: 8, compLeave: true }; }

const employees = [
  { id:1, name:'Clarence', dept:'ceo辦公室', wage:100000 },
  { id:2, name:'Adam', dept:'交易部', wage:70000 },
  { id:3, name:'Michael', dept:'研發部', wage:100000 },
  { id:4, name:'Mason', dept:'交易部', wage:80000 },
  { id:5, name:'Tony', dept:'研發部', wage:70000 },
  { id:6, name:'Peter', dept:'交易部', wage:70000 },
  { id:7, name:'Joy', dept:'業務開發部', wage:90000 },
  { id:10, name:'Jason', dept:'研發部', wage:70000 },
];

const att = {
  1: [{d:'03-10',h:9},{d:'03-11',h:9},{d:'03-12',h:9},{d:'03-13',h:9},{d:'03-16',h:9},{d:'03-17',h:9},{d:'03-18',h:9},{d:'03-24',h:12},{d:'03-25',h:12.43},{d:'03-26',h:13},{d:'03-27',h:9},{d:'03-30',h:13.26},{d:'03-31',h:15.01}],
  2: [{d:'03-02',h:9},{d:'03-03',h:9},{d:'03-04',h:9},{d:'03-05',h:9},{d:'03-06',h:9},{d:'03-09',h:9},{d:'03-10',h:9},{d:'03-11',h:9},{d:'03-12',h:9},{d:'03-13',h:9},{d:'03-16',h:9},{d:'03-17',h:9},{d:'03-18',h:9},{d:'03-19',h:9},{d:'03-23',h:9},{d:'03-24',h:9},{d:'03-25',h:9},{d:'03-26',h:9},{d:'03-27',h:9},{d:'03-29',h:9.07},{d:'03-31',h:8.10}],
  3: [{d:'03-09',h:9},{d:'03-10',h:9},{d:'03-11',h:9},{d:'03-12',h:9},{d:'03-13',h:9},{d:'03-16',h:9},{d:'03-17',h:9},{d:'03-18',h:9},{d:'03-19',h:9},{d:'03-20',h:9},{d:'03-24',h:9},{d:'03-25',h:9},{d:'03-26',h:9},{d:'03-27',h:9},{d:'03-30',h:9},{d:'03-31',h:11.2}],
  4: [{d:'03-02',h:9},{d:'03-03',h:9},{d:'03-04',h:9},{d:'03-05',h:9},{d:'03-06',h:9},{d:'03-09',h:9},{d:'03-10',h:9},{d:'03-11',h:9},{d:'03-12',h:9},{d:'03-13',h:9},{d:'03-16',h:9},{d:'03-17',h:9},{d:'03-18',h:9},{d:'03-19',h:9},{d:'03-20',h:9},{d:'03-23',h:9},{d:'03-24',h:9},{d:'03-25',h:9},{d:'03-26',h:9},{d:'03-27',h:9},{d:'03-30',h:9.43},{d:'03-31',h:10.48}],
  5: [{d:'03-02',h:9},{d:'03-03',h:9},{d:'03-04',h:9},{d:'03-05',h:9},{d:'03-06',h:9},{d:'03-09',h:9},{d:'03-10',h:9},{d:'03-11',h:9},{d:'03-12',h:9},{d:'03-13',h:9},{d:'03-17',h:9},{d:'03-18',h:9},{d:'03-19',h:9},{d:'03-20',h:9},{d:'03-23',h:9},{d:'03-24',h:9},{d:'03-25',h:9},{d:'03-26',h:5},{d:'03-27',h:5},{d:'03-30',h:10.78},{d:'03-31',h:8.5}],
  6: [{d:'03-02',h:9},{d:'03-03',h:9},{d:'03-04',h:9},{d:'03-05',h:9},{d:'03-06',h:9},{d:'03-09',h:9},{d:'03-10',h:9},{d:'03-11',h:9},{d:'03-12',h:9},{d:'03-13',h:9},{d:'03-16',h:9},{d:'03-17',h:9},{d:'03-18',h:9},{d:'03-19',h:9},{d:'03-20',h:9},{d:'03-23',h:9},{d:'03-24',h:9},{d:'03-25',h:9},{d:'03-26',h:8.30},{d:'03-27',h:8.44},{d:'03-30',h:11.74},{d:'03-31',h:18.37}],
  7: [{d:'03-18',h:9},{d:'03-19',h:9},{d:'03-20',h:9},{d:'03-23',h:9},{d:'03-24',h:9},{d:'03-25',h:7.91},{d:'03-26',h:9},{d:'03-27',h:8.50},{d:'03-30',h:9.55},{d:'03-31',h:8.61}],
  10: [{d:'03-23',h:9},{d:'03-24',h:9},{d:'03-25',h:9},{d:'03-26',h:9},{d:'03-27',h:10.20},{d:'03-30',h:10.79}],
};
for(const[id,recs] of Object.entries(att)){for(const r of recs)r.d='2026-'+r.d;}

function calcWeekdayOT(h,r){if(h<=0)return 0;let p=0;p+=Math.min(h,2)*r*(4/3);p+=Math.min(Math.max(h-2,0),2)*r*(5/3);p+=Math.max(h-4,0)*r*(5/3);return p;}
function calcRestdayOT(h,r){if(h<=0)return 0;let p=0;p+=Math.min(h,2)*r*(4/3);p+=Math.min(Math.max(h-2,0),6)*r*(5/3);p+=Math.max(h-8,0)*r*(8/3);return p;}
function calcHolidayOT(h,r,dr){if(h<=0)return 0;let p=dr;if(h>8)p+=(h-8)*r*(8/3);return Math.round(p);}

function classifyDate(dk, sched) {
  if(HOLIDAYS.has(dk))return 'holiday';
  const dow=new Date(dk+'T00:00:00').getDay();
  if(MAKEUP.has(dk))return 'workday';
  if(dow===0)return 'off';
  if(dow===6)return 'rest';
  if(!sched.workDays.has(dow))return 'rest';
  return 'workday';
}
function getWeekKey(ds){const dt=new Date(ds+'T00:00:00');const d=new Date(Date.UTC(dt.getFullYear(),dt.getMonth(),dt.getDate()));const dn=d.getUTCDay()||7;d.setUTCDate(d.getUTCDate()+4-dn);const ys=new Date(Date.UTC(d.getUTCFullYear(),0,1));const wn=Math.ceil((((d-ys)/86400000)+1)/7);return d.getUTCFullYear()+'-W'+String(wn).padStart(2,'0');}

console.log('========== 2026年3月 薪資計算 ==========\n');

for(const emp of employees){
  const s=getSched(emp.dept);
  const wage=emp.wage, rate=wage/240, dailyRate=wage/30;
  const recs=att[emp.id]||[];

  let reqWork=0; const workdayKeys=new Set();
  for(let d=1;d<=31;d++){
    const dt=new Date(2026,2,d);const dow=dt.getDay();
    const key='2026-03-'+String(d).padStart(2,'0');
    if(HOLIDAYS.has(key))continue;
    if(MAKEUP.has(key)||s.workDays.has(dow)){reqWork++;workdayKeys.add(key);}
  }
  const normalH=reqWork*s.stdH;

  const actualDaysSet=new Set(); let actualH=0;
  for(const r of recs){actualDaysSet.add(r.d);actualH+=r.h;}

  const firstCI=recs.length?recs.map(r=>r.d).sort()[0]:null;
  let unpaidDays=0;
  for(const k of workdayKeys){
    if(!actualDaysSet.has(k)){
      if(s.free)continue;
      if(firstCI&&k<firstCI){unpaidDays++;continue;}
      unpaidDays++;
    }
  }

  const weekMap=new Map();
  for(const r of recs){
    const wk=getWeekKey(r.d);const type=classifyDate(r.d,s);
    if(!weekMap.has(wk))weekMap.set(wk,{weekday:0,rest:0,holiday:0,off:0});
    weekMap.get(wk)[type]+=r.h;
  }

  let weekdayOTRaw=0,restdayH=0,holidayH=0,offH=0;
  for(const[wk,w]of weekMap){
    restdayH+=w.rest;holidayH+=w.holiday;offH+=w.off;
    if(w.weekday>40)weekdayOTRaw+=w.weekday-40;
  }

  const grossUnpaidDeduct=Math.round(unpaidDays*dailyRate);
  let compOffsetAmt=0,effWOT=weekdayOTRaw,effRH=restdayH,effHH=holidayH+offH;
  const totalExtraH=weekdayOTRaw+restdayH+holidayH+offH;

  if(s.compLeave){
    const surplusH=actualH-normalH;
    if(surplusH>=0){
      compOffsetAmt=grossUnpaidDeduct;
      if(totalExtraH>0&&surplusH<totalExtraH){
        const ratio=surplusH/totalExtraH;
        effWOT=weekdayOTRaw*ratio;effRH=restdayH*ratio;effHH=(holidayH+offH)*ratio;
      }
    }else{
      const shortD=Math.round(-surplusH*rate);
      compOffsetAmt=Math.max(0,grossUnpaidDeduct-shortD);
      effWOT=0;effRH=0;effHH=0;
    }
  }

  let wH=effWOT,rH=effRH,capped=false;
  if(wH+rH>46){const ratio=46/(wH+rH);wH*=ratio;rH*=ratio;capped=true;}

  const wOTPay=calcWeekdayOT(wH,rate);
  const rOTPay=calcRestdayOT(rH,rate);
  const hOTPay=calcHolidayOT(effHH,rate,dailyRate);
  const otPay=Math.round(wOTPay+rOTPay+hOTPay);

  const totalPay=Math.max(0,Math.round(wage+otPay-grossUnpaidDeduct+compOffsetAmt));
  const netPay=Math.max(0,totalPay-1855);

  console.log('------------------------------------------------------------');
  console.log(emp.name.padEnd(10)+' | '+emp.dept.padEnd(8)+' | $'+wage.toLocaleString());
  console.log('  排班: '+s.workDays.size+'天x'+s.stdH+'h'+(s.free?' (自由出勤)':'')+' compLeave='+s.compLeave);
  console.log('  應出勤: '+reqWork+'天 '+normalH+'h | 實際: '+actualDaysSet.size+'天 '+actualH.toFixed(1)+'h | 差:'+(actualH-normalH>=0?'+':'')+(actualH-normalH).toFixed(1)+'h');
  console.log('  首次打卡: '+firstCI+' | 缺勤: '+unpaidDays+'天 扣$'+grossUnpaidDeduct.toLocaleString());
  console.log('  OT原始: 平日'+weekdayOTRaw.toFixed(1)+'h 休息日'+restdayH.toFixed(1)+'h 例假'+offH.toFixed(1)+'h');
  if(s.compLeave){
    console.log('  補班: 補回$'+compOffsetAmt.toLocaleString()+' | 有效OT: 平日'+effWOT.toFixed(1)+'h 休'+effRH.toFixed(1)+'h 假'+effHH.toFixed(1)+'h');
  }
  if(capped)console.log('  !! 46h上限');
  console.log('  加班費: $'+otPay.toLocaleString()+' (平$'+Math.round(wOTPay)+' 休$'+Math.round(rOTPay)+' 假$'+Math.round(hOTPay)+')');
  console.log('  應發=$'+wage.toLocaleString()+' + OT$'+otPay.toLocaleString()+' - 缺$'+grossUnpaidDeduct.toLocaleString()+' + 補$'+compOffsetAmt.toLocaleString()+' = $'+totalPay.toLocaleString());
  console.log('  勞健保: -$1,855 (勞保$1,145 健保$710)');
  console.log('  >>> 實發: $'+netPay.toLocaleString());
  console.log('');
}
