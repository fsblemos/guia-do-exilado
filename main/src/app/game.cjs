'use strict';
// Everything that differs between Path of Exile 1 and 2 on the network side lives here.
// This fork targets PoE1: the trade API is the original `/api/trade` (no realm in the path), poe.ninja is under `/poe1`.

const GAME = 'poe1';
const TRADE_API = 'trade';
// PoE1 trade has no realm segment in the path; the PC realm is the default.
const TRADE_REALM = '';
const NINJA_GAME = 'poe1';
// The trade site lists PC, Xbox and PlayStation leagues together; only PC leagues are searchable here.
const TRADE_LEAGUE_REALM = 'pc';

function tradeSearchPath(league) {
  return `/api/${TRADE_API}/search/${TRADE_REALM ? TRADE_REALM + '/' : ''}${encodeURIComponent(league)}`;
}

function tradeExchangePath(league) {
  return `/api/${TRADE_API}/exchange/${TRADE_REALM ? TRADE_REALM + '/' : ''}${encodeURIComponent(league)}`;
}

function tradeFetchPath(ids, queryId) {
  return `/api/${TRADE_API}/fetch/${ids.join(',')}?query=${queryId}${TRADE_REALM ? '&realm=' + TRADE_REALM : ''}`;
}

function tradeDataPath(kind) {
  return `/api/${TRADE_API}/data/${kind}`;
}

module.exports = { GAME, TRADE_API, TRADE_REALM, NINJA_GAME, TRADE_LEAGUE_REALM, tradeSearchPath, tradeExchangePath, tradeFetchPath, tradeDataPath };
