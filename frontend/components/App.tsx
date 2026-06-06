"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";
const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS||"0x0") as `0x${string}`;
const ABI = [
  {name:"create",type:"function",stateMutability:"nonpayable",inputs:[{name:"title",type:"string"},{name:"desc",type:"string"},{name:"startPrice",type:"uint256"},{name:"durationHours",type:"uint256"}],outputs:[]},
  {name:"bid",type:"function",stateMutability:"payable",inputs:[{name:"id",type:"uint256"}],outputs:[]},
  {name:"settle",type:"function",stateMutability:"nonpayable",inputs:[{name:"id",type:"uint256"}],outputs:[]},
  {name:"getAuction",type:"function",stateMutability:"view",inputs:[{name:"id",type:"uint256"}],outputs:[{type:"tuple",components:[{name:"seller",type:"address"},{name:"title",type:"string"},{name:"description",type:"string"},{name:"startPrice",type:"uint256"},{name:"highestBid",type:"uint256"},{name:"highestBidder",type:"address"},{name:"endTime",type:"uint256"},{name:"settled",type:"bool"},{name:"createdAt",type:"uint256"}]}]},
  {name:"totalAuctions",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
  {name:"isActive",type:"function",stateMutability:"view",inputs:[{name:"id",type:"uint256"}],outputs:[{type:"bool"}]},
] as const;
const fmt=(a:string)=>`${a.slice(0,6)}...${a.slice(-4)}`;
function Countdown({endTime}:{endTime:bigint}){
  const [t,setT]=useState("");
  useEffect(()=>{const u=()=>{const d=Number(endTime)*1000-Date.now();if(d<=0){setT("Ended");return;}const h=Math.floor(d/3600000),m=Math.floor(d%3600000/60000),s=Math.floor(d%60000/1000);setT(`${h}h ${m}m ${s}s`);};u();const id=setInterval(u,1000);return()=>clearInterval(id);},[endTime]);
  return <span>{t}</span>;
}
export default function App(){
  const {address,isConnected}=useAccount();
  const [tab,setTab]=useState<"browse"|"create">("browse");
  const [viewId,setViewId]=useState("0");
  const [bidAmt,setBidAmt]=useState("");
  const [form,setForm]=useState({title:"",desc:"",start:"1",hours:"24"});
  const {data:total,refetch:rTotal}=useReadContract({address:ADDR,abi:ABI,functionName:"totalAuctions"});
  const {data:auction,refetch:rAuction}=useReadContract({address:ADDR,abi:ABI,functionName:"getAuction",args:[BigInt(viewId||"0")]});
  const {data:active}=useReadContract({address:ADDR,abi:ABI,functionName:"isActive",args:[BigInt(viewId||"0")]});
  const {writeContract,data:txHash,isPending,reset}=useWriteContract();
  const {isSuccess,isLoading:isConfirming}=useWaitForTransactionReceipt({hash:txHash,query:{enabled:!!txHash}});
  useEffect(()=>{if(!isSuccess)return;rTotal();rAuction();reset();setForm({title:"",desc:"",start:"1",hours:"24"});setTab("browse");},[isSuccess]);// eslint-disable-line
  const busy=isPending||isConfirming;
  const ended=auction&&!active&&!auction.settled;
  const isSeller=address?.toLowerCase()===auction?.seller.toLowerCase();
  const minBid=auction?auction.highestBid>0n?auction.highestBid+BigInt(1e15):auction.startPrice:0n;
  return(
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">🔨</span><span className="font-bold text-lg">Arc Auction</span><span className="text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">{total?.toString()??"0"} auctions</span></div>
        <ConnectButton/>
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-amber-400 to-orange-500 bg-clip-text text-transparent">Live Auction 🔨</h1><p className="text-gray-400 text-sm mt-1">Bid on items with USDC on Arc</p></div>
        {busy&&<div className="text-center text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl py-3 animate-pulse">{isPending?"Confirm in wallet...":"Processing..."}</div>}
        <div className="flex gap-2">{(["browse","create"] as const).map(t=><button key={t} onClick={()=>setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-amber-500 text-black":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="create"?"List Item":"Browse"}</button>)}</div>
        {tab==="create"&&<div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          {[["title","Item Title","Rare collectible..."],["desc","Description","Details..."]].map(([k,l,p])=>(
            <div key={k} className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">{l}</label><input value={(form as any)[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} placeholder={p} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500"/></div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Start Price (USDC)</label><input value={form.start} onChange={e=>setForm(f=>({...f,start:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-amber-500"/></div>
            <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Duration (hours)</label><input value={form.hours} onChange={e=>setForm(f=>({...f,hours:e.target.value}))} type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-amber-500"/></div>
          </div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[form.title,form.desc,parseEther(form.start||"0"),BigInt(form.hours||"1")]})} disabled={!isConnected||busy||!form.title} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black hover:opacity-90 disabled:opacity-40">{busy?"Creating...":"List for Auction 🔨"}</button>
        </div>}
        {tab==="browse"&&<div className="space-y-4">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Auction ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500"/>
          {auction&&<div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div><h3 className="font-bold text-lg">{auction.title}</h3><p className="text-xs text-gray-500">by {fmt(auction.seller)}</p></div>
              <span className={`text-xs px-2 py-1 rounded-full font-semibold ${auction.settled?"bg-blue-500/20 text-blue-400":active?"bg-amber-500/20 text-amber-400":"bg-gray-700 text-gray-400"}`}>{auction.settled?"Settled":active?"Live":"Ended"}</span>
            </div>
            <p className="text-sm text-gray-400">{auction.description}</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-gray-800 rounded-xl p-3"><div className="text-gray-500 text-xs">Start Price</div><div className="font-bold text-gray-300">{formatEther(auction.startPrice)} USDC</div></div>
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3"><div className="text-amber-500 text-xs">Highest Bid</div><div className="font-bold text-amber-400">{auction.highestBid>0n?formatEther(auction.highestBid)+" USDC":"No bids"}</div></div>
            </div>
            {auction.highestBidder!=="0x0000000000000000000000000000000000000000"&&<div className="text-sm text-gray-400">Leader: <span className="font-mono text-amber-400">{fmt(auction.highestBidder)}</span>{address?.toLowerCase()===auction.highestBidder.toLowerCase()&&<span className="ml-2 text-xs text-green-400">← You!</span>}</div>}
            {active&&<div className="text-sm text-gray-400">Ends in: <span className="text-amber-400 font-semibold"><Countdown endTime={auction.endTime}/></span></div>}
            {active&&<div className="flex gap-2"><input value={bidAmt} onChange={e=>setBidAmt(e.target.value)} type="number" placeholder={`Min: ${formatEther(minBid)} USDC`} className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none"/><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"bid",args:[BigInt(viewId)],value:parseEther(bidAmt||"0")})} disabled={!isConnected||busy} className="px-4 py-2 bg-amber-500 text-black font-bold rounded-xl hover:bg-amber-400 disabled:opacity-40">{busy?"...":"Bid"}</button></div>}
            {ended&&<button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"settle",args:[BigInt(viewId)]})} disabled={busy} className="w-full py-3 bg-blue-500 text-white font-bold rounded-xl hover:bg-blue-400 disabled:opacity-40">{busy?"...":"Settle Auction"}</button>}
          </div>}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-amber-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
