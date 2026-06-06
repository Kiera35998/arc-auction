// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArcAuction {
    struct Auction {
        address seller; string title; string description;
        uint256 startPrice; uint256 highestBid; address highestBidder;
        uint256 endTime; bool settled; uint256 createdAt;
    }
    Auction[] public auctions;
    event AuctionCreated(uint256 indexed id, address seller, string title, uint256 startPrice);
    event BidPlaced(uint256 indexed id, address bidder, uint256 amount);
    event AuctionSettled(uint256 indexed id, address winner, uint256 amount);

    function create(string calldata title, string calldata desc, uint256 startPrice, uint256 durationHours) external {
        require(startPrice > 0 && durationHours > 0 && durationHours <= 720, "Invalid params");
        auctions.push(Auction(msg.sender, title, desc, startPrice, 0, address(0), block.timestamp + durationHours * 1 hours, false, block.timestamp));
        emit AuctionCreated(auctions.length - 1, msg.sender, title, startPrice);
    }
    function bid(uint256 id) external payable {
        Auction storage a = auctions[id];
        require(block.timestamp < a.endTime && !a.settled, "Ended");
        require(msg.value > a.highestBid && msg.value >= a.startPrice, "Bid too low");
        if (a.highestBidder != address(0)) {
            (bool ok,) = payable(a.highestBidder).call{value: a.highestBid}("");
            require(ok, "Refund failed");
        }
        a.highestBid = msg.value; a.highestBidder = msg.sender;
        emit BidPlaced(id, msg.sender, msg.value);
    }
    function settle(uint256 id) external {
        Auction storage a = auctions[id];
        require(block.timestamp >= a.endTime && !a.settled, "Cannot settle");
        a.settled = true;
        if (a.highestBidder != address(0)) {
            (bool ok,) = payable(a.seller).call{value: a.highestBid}("");
            require(ok, "Transfer failed");
            emit AuctionSettled(id, a.highestBidder, a.highestBid);
        }
    }
    function getAuction(uint256 id) external view returns (Auction memory) { return auctions[id]; }
    function totalAuctions() external view returns (uint256) { return auctions.length; }
    function isActive(uint256 id) external view returns (bool) { return block.timestamp < auctions[id].endTime && !auctions[id].settled; }
}
