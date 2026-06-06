const hre = require("hardhat");
async function main() {
  const [d] = await hre.ethers.getSigners();
  console.log("Deploying:", d.address);
  const C = await hre.ethers.getContractFactory("ArcAuction");
  const c = await C.deploy();
  await c.waitForDeployment();
  const addr = await c.getAddress();
  console.log("ArcAuction deployed:", addr);
  console.log("NEXT_PUBLIC_CONTRACT_ADDRESS="+addr);
}
main().catch(e=>{console.error(e);process.exit(1)});
