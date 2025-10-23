# routes/stock.py
from fastapi import APIRouter, Query, HTTPException, Request
from typing import List, Optional
import yfinance as yf
from app.utils.ai import generate_chat_response
from app.utils.db import get_user_watchlist, add_to_watchlist, remove_from_watchlist, update_watchlist_position
import os
import requests
from datetime import datetime, timedelta
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

router = APIRouter()

@router.get("/watchlist")
def get_user_stock_watchlist(request: Request):
    """
    Get the user's stock watchlist with real-time data
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        # Get user's watchlist from database
        user_watchlist = get_user_watchlist(user_id)
        
        # If user has no stocks, return empty watchlist
        if not user_watchlist:
            return {
                "stocks": [],
                "total_value": 0,
                "total_change": 0,
                "last_updated": datetime.now().isoformat()
            }
        
        stocks = []
        total_value = 0
        total_cost_basis = 0
        
        for position in user_watchlist:
            stock_data = get_stock_data(position["ticker"])
            if stock_data:
                # Add position data to stock
                stock_data["quantity"] = position["quantity"]
                stock_data["purchase_price"] = position["purchase_price"]
                stock_data["date_added"] = position["date_added"]
                
                # Calculate position values
                if position["quantity"] > 0:
                    position_value = stock_data["price"] * position["quantity"]
                    cost_basis = position["purchase_price"] * position["quantity"]
                    stock_data["position_value"] = position_value
                    stock_data["cost_basis"] = cost_basis
                    stock_data["position_gain_loss"] = position_value - cost_basis
                    stock_data["position_gain_loss_percent"] = ((position_value - cost_basis) / cost_basis * 100) if cost_basis > 0 else 0
                    
                    total_value += position_value
                    total_cost_basis += cost_basis
                else:
                    stock_data["position_value"] = 0
                    stock_data["cost_basis"] = 0
                    stock_data["position_gain_loss"] = 0
                    stock_data["position_gain_loss_percent"] = 0
                
                stocks.append(stock_data)
        
        total_gain_loss = total_value - total_cost_basis
        
        return {
            "stocks": stocks,
            "total_value": total_value,
            "total_cost_basis": total_cost_basis,
            "total_gain_loss": total_gain_loss,
            "total_gain_loss_percent": (total_gain_loss / total_cost_basis * 100) if total_cost_basis > 0 else 0,
            "last_updated": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get watchlist: {str(e)}")

def get_stock_data(symbol: str):
    """
    Get comprehensive stock data for a symbol
    """
    try:
        stock = yf.Ticker(symbol)
        info = stock.info
        hist = stock.history(period="5d", interval="1d")
        
        if hist.empty:
            return None
        
        current_price = info.get("currentPrice") or hist["Close"].iloc[-1]
        previous_close = info.get("previousClose") or hist["Close"].iloc[-2] if len(hist) > 1 else current_price
        
        change = current_price - previous_close
        change_percent = (change / previous_close) * 100 if previous_close else 0
        
        # Generate sparkline data from recent history
        sparkline_data = hist["Close"].tail(8).tolist()
        
        return {
            "symbol": symbol,
            "name": info.get("shortName", symbol),
            "price": round(current_price, 2),
            "change": round(change, 2),
            "change_percent": round(change_percent, 2),
            "volume": info.get("volume", 0),
            "market_cap": info.get("marketCap", 0),
            "sparkline_data": [round(price, 2) for price in sparkline_data],
            "last_updated": datetime.now().isoformat()
        }
    except Exception as e:
        print(f"Error getting stock data for {symbol}: {str(e)}")
        return None

@router.post("/watchlist/add")
def add_stock_to_watchlist(request: Request, symbol: str, quantity: float = 0, purchase_price: float = 0):
    """
    Add a stock to user's watchlist with optional quantity and purchase price
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        # Validate symbol exists
        stock_data = get_stock_data(symbol.upper())
        if not stock_data:
            raise HTTPException(status_code=404, detail="Stock symbol not found")
        
        # Add to watchlist with quantity and purchase price
        add_to_watchlist(user_id, symbol.upper(), quantity, purchase_price)
        return {"message": f"Added {symbol.upper()} to watchlist"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to add stock: {str(e)}")

@router.put("/watchlist/update")
def update_stock_position(request: Request, symbol: str, quantity: float, purchase_price: float = None):
    """
    Update quantity and purchase price for a stock position
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        update_watchlist_position(user_id, symbol.upper(), quantity, purchase_price)
        return {"message": f"Updated {symbol.upper()} position"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update position: {str(e)}")

@router.delete("/watchlist/remove")
def remove_stock_from_watchlist(request: Request, symbol: str):
    """
    Remove a stock from user's watchlist
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        remove_from_watchlist(user_id, symbol.upper())
        return {"message": f"Removed {symbol.upper()} from watchlist"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to remove stock: {str(e)}")

@router.get("/ai-insight/{symbol}")
def get_ai_stock_insight(symbol: str, request: Request):
    """
    Get AI-generated insight for a specific stock
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        stock_data = get_stock_data(symbol.upper())
        if not stock_data:
            raise HTTPException(status_code=404, detail="Stock not found")
        
        # Create prompt for AI analysis
        prompt = f"""Analyze {symbol} stock briefly:
        Price: ${stock_data['price']} ({stock_data['change_percent']:.1f}% today)
        Volume: {stock_data['volume']:,}
        
        Provide a very brief 15-word market insight focusing on price action and momentum. No portfolio management advice."""
        
        insight = generate_chat_response([], prompt)
        
        return {
            "symbol": symbol.upper(),
            "insight": insight,
            "generated_at": datetime.now().isoformat()
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate insight: {str(e)}")

@router.get("/market-assistant")
def get_market_assistant_summary(request: Request):
    """
    Get AI-powered market assistant summary based on user's portfolio
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        # Get user's watchlist
        user_watchlist = get_user_watchlist(user_id)
        
        if not user_watchlist:
            return {
                "summary": "Your watchlist is empty. Add some stocks to get personalized market insights!",
                "generated_at": datetime.now().isoformat()
            }
        
        # Get stock data for portfolio analysis
        portfolio_data = []
        total_value = 0
        total_cost_basis = 0
        
        for position in user_watchlist:
            stock_data = get_stock_data(position["ticker"])
            if stock_data and position["quantity"] > 0:
                position_value = stock_data["price"] * position["quantity"]
                cost_basis = position["purchase_price"] * position["quantity"]
                
                portfolio_data.append({
                    "symbol": position["ticker"],
                    "price": stock_data["price"],
                    "change_percent": stock_data["change_percent"],
                    "quantity": position["quantity"],
                    "position_value": position_value,
                    "gain_loss_percent": ((position_value - cost_basis) / cost_basis * 100) if cost_basis > 0 else 0
                })
                
                total_value += position_value
                total_cost_basis += cost_basis
        
        # Create AI prompt for market analysis
        if portfolio_data:
            portfolio_summary = f"Portfolio value: ${total_value:,.2f}, "
            portfolio_summary += f"Total gain/loss: {((total_value - total_cost_basis) / total_cost_basis * 100) if total_cost_basis > 0 else 0:.1f}%\n"
            
            portfolio_summary += "Holdings:\n"
            for stock in portfolio_data:
                portfolio_summary += f"- {stock['symbol']}: {stock['quantity']} shares, ${stock['position_value']:,.2f} value, {stock['change_percent']:.1f}% daily change, {stock['gain_loss_percent']:.1f}% total return\n"
        else:
            portfolio_summary = f"User is tracking {len(user_watchlist)} stocks but has no positions with quantities."
        
        prompt = f"""As a market assistant, analyze this portfolio and provide insights:

{portfolio_summary}

Provide a brief, actionable market summary covering:
1. Overall portfolio performance
2. Sector/stock highlights  
3. Market outlook or recommendations
4. Risk assessment if applicable

Keep response under 100 words and focus on actionable insights."""
        
        summary = generate_chat_response([], prompt)
        
        return {
            "summary": summary,
            "portfolio_value": total_value,
            "portfolio_gain_loss_percent": ((total_value - total_cost_basis) / total_cost_basis * 100) if total_cost_basis > 0 else 0,
            "stocks_tracked": len(user_watchlist),
            "positions_held": len(portfolio_data),
            "generated_at": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate market summary: {str(e)}")

@router.get("/news/{symbol}")
def get_stock_news(symbol: str, request: Request):
    """
    Get stock-specific news for a symbol
    """
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        # Generate stock-specific news (in production, use a real news API)
        news = [
            {
                "title": f"{symbol} Reports Strong Q3 Earnings, Beats Estimates",
                "time": "2 hours ago",
                "impact": f"Positive for {symbol}",
                "url": "#",
                "symbol": symbol
            },
            {
                "title": f"Analyst Upgrades {symbol} Price Target to $200",
                "time": "5 hours ago", 
                "impact": f"Bullish outlook for {symbol}",
                "url": "#",
                "symbol": symbol
            },
            {
                "title": f"{symbol} Announces New Product Launch",
                "time": "1 day ago",
                "impact": f"Innovation driver for {symbol}",
                "url": "#",
                "symbol": symbol
            }
        ]
        
        return {"news": news, "symbol": symbol}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get news: {str(e)}")

@router.get("/chart/{symbol}")
def get_stock_chart(symbol: str, period: str = "1m", request: Request = None):
    """
    Get historical chart data for a stock symbol
    """
    # Allow unauthenticated access for chart data (public endpoint)
    # user_id = request.session.get("user_id") if request else None
    # if not user_id:
    #     raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        import yfinance as yf
        from datetime import datetime, timedelta
        
        # Map period to yfinance period
        period_map = {
            "1m": "1mo",
            "3m": "3mo", 
            "ytd": "ytd"
        }
        
        yf_period = period_map.get(period, "1mo")
        
        ticker = yf.Ticker(symbol.upper())
        hist = ticker.history(period=yf_period)
        
        if hist.empty:
            raise HTTPException(status_code=404, detail="No chart data available")
        
        # Convert to chart data format
        chart_data = []
        for date, row in hist.iterrows():
            chart_data.append({
                "date": date.strftime("%Y-%m-%d"),
                "price": round(row["Close"], 2)
            })
        
        return {
            "chart_data": chart_data,
            "symbol": symbol.upper(),
            "period": period
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get chart data: {str(e)}")

@router.get("/market-news")
def get_market_news():
    """
    Get recent market news
    """
    try:
        # This is a simplified news feed - in production you'd use a real news API
        news = [
            {
                "title": "Tech Stocks Rally on AI Breakthrough",
                "time": "2 hours ago",
                "impact": "Positive for GOOGL, MSFT",
                "url": "#"
            },
            {
                "title": "Electric Vehicle Sales Data Released",
                "time": "5 hours ago", 
                "impact": "Relevant for TSLA",
                "url": "#"
            },
            {
                "title": "Federal Reserve Policy Update",
                "time": "1 day ago",
                "impact": "Market-wide impact",
                "url": "#"
            }
        ]
        
        return {"news": news}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get news: {str(e)}")
