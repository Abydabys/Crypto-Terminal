const userBalance=document.getElementById('user-balance');
const totalPnl=document.getElementById('total-pnl');
const priceBtc=document.getElementById('price-btc');
const priceEth=document.getElementById('price-eth');
const priceLtc=document.getElementById('price-ltc');
const priceTime=document.getElementById('price-updated');
const errorBar=document.getElementById('error-bar');
const form=document.getElementById('trade-form');
const selectCoin=document.getElementById('select-coin');
const selectType=document.getElementById('select-type');
const inputVolume=document.getElementById('input-volume');
const tradeBtn=document.getElementById('trade-btn');
const body=document.getElementById('positions-body');
const emptyState=document.getElementById('empty-state');
let usdBalance=10000;
let currentPrices={btc:0,eth:0,ltc:0};
let openPositions=[];
let positionIdCounter=1;

async function getLivePrices(){
    try{
        const response=await fetch('https://api.binance.com/api/v3/ticker/price?symbols=["BTCUSDT","ETHUSDT","LTCUSDT"]');
        if(!response.ok) throw new Error('Binance недоступен');
        const data=await response.json();
        data.forEach(item=>{
            const price=parseFloat(item.price);
            if(item.symbol==='BTCUSDT') currentPrices.btc=price;
            if(item.symbol==='ETHUSDT') currentPrices.eth=price;
            if(item.symbol==='LTCUSDT') currentPrices.ltc=price;
        });
        priceBtc.textContent='$'+currentPrices.btc.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
        priceEth.textContent='$'+currentPrices.eth.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
        priceLtc.textContent='$'+currentPrices.ltc.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
        priceTime.textContent='Обновлено: '+new Date().toLocaleTimeString();
        if(openPositions.length>0) renderPositions();
    }catch(err){
        priceTime.textContent='Ошибка обновления цен';
        console.error(err);
    }
}

setInterval(getLivePrices,5000);
getLivePrices();

form.addEventListener('submit',function(e){
    e.preventDefault();
    const coin=selectCoin.value;
    const type=selectType.value;
    const volume=parseFloat(inputVolume.value);
    if(!volume||volume<=0){
        errorBar.textContent='Введите корректный объём сделки.';
        errorBar.classList.remove('hidden');
        return;
    }
    if(volume>usdBalance){
        errorBar.textContent=`Недостаточно средств. Доступно: $${usdBalance.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
        errorBar.classList.remove('hidden');
        return;
    }
    if(currentPrices[coin]===0){
        errorBar.textContent='Цены ещё не загружены. Подождите секунду.';
        errorBar.classList.remove('hidden');
        return;
    }
    errorBar.classList.add('hidden');
    openPositions.push({id:positionIdCounter++,coin,type,entryPrice:currentPrices[coin],usdVolume:volume});
    usdBalance-=volume;
    userBalance.textContent=usdBalance.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    renderPositions();
    inputVolume.value='';
});

function renderPositions(){
    body.innerHTML='';
    if(openPositions.length===0){
        emptyState.classList.remove('hidden');
        totalPnl.textContent='0.00';
        totalPnl.className='stat-value';
        return;
    }
    emptyState.classList.add('hidden');
    let total=0;
    openPositions.forEach(pos=>{
        const current=currentPrices[pos.coin];
        const pnl=pos.type==='BUY'
            ?pos.usdVolume*(current/pos.entryPrice-1)
            :pos.usdVolume*(1-current/pos.entryPrice);
        total+=pnl;
        const tr=document.createElement('tr');
        tr.dataset.id=pos.id;
        tr.innerHTML=`
            <td>${pos.coin.toUpperCase()}</td>
            <td><span class="badge ${pos.type==='BUY'?'buy':'sell'}">${pos.type}</span></td>
            <td>$${pos.entryPrice.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}</td>
            <td>$${current?current.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'—'}</td>
            <td>$${pos.usdVolume.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}</td>
            <td class="${pnl>=0?'profit':'loss'}">${pnl>=0?'+':'-'}$${Math.abs(pnl).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}</td>
            <td><button class="btn-close" data-id="${pos.id}">Закрыть</button></td>
        `;
        body.appendChild(tr);
    });
    totalPnl.textContent=(total>=0?'+$':'-$')+Math.abs(total).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    totalPnl.className='stat-value '+(total>=0?'profit':'loss');
}

body.addEventListener('click',function(e){
    if(!e.target.classList.contains('btn-close')) return;
    const id=parseInt(e.target.dataset.id);
    const pos=openPositions.find(p=>p.id===id);
    if(!pos) return;
    const current=currentPrices[pos.coin];
    const pnl=pos.type==='BUY'
        ?pos.usdVolume*(current/pos.entryPrice-1)
        :pos.usdVolume*(1-current/pos.entryPrice);
    usdBalance+=pos.usdVolume+pnl;
    userBalance.textContent=usdBalance.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
    openPositions=openPositions.filter(p=>p.id!==id);
    renderPositions();
});