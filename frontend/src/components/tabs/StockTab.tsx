import { useState, useEffect } from "react";
import { TrendingUp, TrendingDown, Plus, Sparkles, DollarSign, X, RefreshCw, Edit3, Check, X as XIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  change_percent: number;
  volume: number;
  market_cap: number;
  sparkline_data: number[];
  chart_data_1m?: {date: string, price: number}[];
  chart_data_3m?: {date: string, price: number}[];
  chart_data_ytd?: {date: string, price: number}[];
  last_updated: string;
  quantity: number;
  purchase_price: number;
  position_value: number;
  cost_basis: number;
  position_gain_loss: number;
  position_gain_loss_percent: number;
  date_added: string;
  ai_insight?: string;
  news?: NewsItem[];
}

interface WatchlistData {
  stocks: Stock[];
  total_value: number;
  total_cost_basis: number;
  total_gain_loss: number;
  total_gain_loss_percent: number;
  last_updated: string;
}

interface MarketAssistant {
  summary: string;
  portfolio_value: number;
  portfolio_gain_loss_percent: number;
  stocks_tracked: number;
  positions_held: number;
  generated_at: string;
}

interface NewsItem {
  title: string;
  time: string;
  impact: string;
  url: string;
  symbol?: string;
}

interface StockTabProps {
  onPushToCopilot?: (data: any, source: string) => void;
}

export function StockTab({ onPushToCopilot }: StockTabProps) {
  const [watchlistData, setWatchlistData] = useState<WatchlistData | null>(null);
  const [marketAssistant, setMarketAssistant] = useState<MarketAssistant | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newSymbol, setNewSymbol] = useState("");
  const [newQuantity, setNewQuantity] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isAddingStock, setIsAddingStock] = useState(false);
  const [expandedInsights, setExpandedInsights] = useState<Set<string>>(new Set());
  const [editingPosition, setEditingPosition] = useState<string | null>(null);
  const [editQuantity, setEditQuantity] = useState<string>("");
  const [editMode, setEditMode] = useState<"shares" | "total">("shares");
  const [editTotalValue, setEditTotalValue] = useState<string>("");
  const [stockNews, setStockNews] = useState<{[symbol: string]: NewsItem[]}>({});
  const [chartPeriod, setChartPeriod] = useState<{[symbol: string]: string}>({});

  useEffect(() => {
    loadWatchlist();
    loadMarketNews();
    loadMarketAssistant();
  }, []);

  const loadMarketAssistant = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/stock/market-assistant`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setMarketAssistant(data);
      }
    } catch (error) {
      console.error('Failed to load market assistant:', error);
    }
  };

  const loadWatchlist = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/stock/watchlist`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setWatchlistData(data);
        
        // Automatically load 1M chart data for each stock
        if (data.stocks && data.stocks.length > 0) {
          data.stocks.forEach((stock: Stock) => {
            loadStockChart(stock.symbol, '1m');
          });
        }
      } else {
        // If not authenticated, create sample data for testing
        console.log('Not authenticated, creating sample data for testing');
        const sampleData = {
          stocks: [
            {
              symbol: "AAPL",
              name: "Apple Inc.",
              price: 252.29,
              change: 4.84,
              change_percent: 1.96,
              volume: 49146961,
              market_cap: 3744100000000,
              sparkline_data: [],
              quantity: 0,
              purchase_price: 0,
              position_value: 0,
              cost_basis: 0,
              position_gain_loss: 0,
              position_gain_loss_percent: 0,
              date_added: new Date().toISOString(),
              last_updated: new Date().toISOString()
            },
            {
              symbol: "TSLA",
              name: "Tesla, Inc.",
              price: 439.31,
              change: -10.54,
              change_percent: -2.34,
              volume: 89331578,
              market_cap: 1460800000000,
              sparkline_data: [],
              quantity: 0,
              purchase_price: 0,
              position_value: 0,
              cost_basis: 0,
              position_gain_loss: 0,
              position_gain_loss_percent: 0,
              date_added: new Date().toISOString(),
              last_updated: new Date().toISOString()
            }
          ],
          total_value: 0,
          total_cost_basis: 0,
          total_gain_loss: 0,
          total_gain_loss_percent: 0,
          last_updated: new Date().toISOString()
        };
        
        setWatchlistData(sampleData);
        
        // Load chart data for sample stocks
        sampleData.stocks.forEach((stock) => {
          loadStockChart(stock.symbol, '1m');
        });
      }
    } catch (error) {
      console.error('Failed to load watchlist:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMarketNews = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/stock/market-news`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setNews(data.news || []);
      }
    } catch (error) {
      console.error('Failed to load market news:', error);
    }
  };

  const addStock = async () => {
    if (!newSymbol.trim()) return;
    
    setIsAddingStock(true);
    try {
      const quantity = parseFloat(newQuantity) || 0;
      const price = parseFloat(newPrice) || 0;
      
      const params = new URLSearchParams({
        symbol: newSymbol.toUpperCase(),
        quantity: quantity.toString(),
        purchase_price: price.toString()
      });
      
      const response = await fetch(`${API_BASE_URL}/stock/watchlist/add?${params}`, {
        method: 'POST',
        credentials: 'include'
      });
      
      if (response.ok) {
        setNewSymbol("");
        setNewQuantity("");
        setNewPrice("");
        loadWatchlist(); // Refresh the watchlist
        loadMarketAssistant(); // Refresh market assistant
      } else {
        const error = await response.json();
        alert(error.detail || 'Failed to add stock');
      }
    } catch (error) {
      console.error('Failed to add stock:', error);
      alert('Failed to add stock');
    } finally {
      setIsAddingStock(false);
    }
  };

  const startEditingPosition = (stock: Stock) => {
    setEditingPosition(stock.symbol);
    setEditQuantity(stock.quantity.toString());
    setEditMode("shares");
    setEditTotalValue((stock.quantity * stock.price).toFixed(2));
  };

  const cancelEditing = () => {
    setEditingPosition(null);
    setEditQuantity("");
    setEditMode("shares");
    setEditTotalValue("");
  };

  const handleTotalValueChange = (value: string, currentPrice: number) => {
    setEditTotalValue(value);
    const totalValue = parseFloat(value) || 0;
    const calculatedShares = totalValue / currentPrice;
    setEditQuantity(calculatedShares.toFixed(6)); // Show up to 6 decimal places for precision
  };

  const handleQuantityChange = (value: string, currentPrice: number) => {
    setEditQuantity(value);
    const shares = parseFloat(value) || 0;
    const totalValue = shares * currentPrice;
    setEditTotalValue(totalValue.toFixed(2));
  };

  const savePosition = async () => {
    if (!editingPosition) return;
    
    const quantity = parseFloat(editQuantity) || 0;
    
    // Find the current stock to get its market price
    const currentStock = watchlistData?.stocks.find(s => s.symbol === editingPosition);
    const currentPrice = currentStock?.price || 0;
    
    await updatePosition(editingPosition, quantity, currentPrice);
  };

  const loadStockNews = async (symbol: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/stock/news/${symbol}`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setStockNews(prev => ({
          ...prev,
          [symbol]: data.news || []
        }));
      }
    } catch (error) {
      console.error(`Failed to load news for ${symbol}:`, error);
    }
  };

  const loadStockChart = async (symbol: string, period: string) => {
    try {
      console.log(`Loading chart for ${symbol} with period ${period}`);
      const response = await fetch(`${API_BASE_URL}/stock/chart/${symbol}?period=${period}`, {
        credentials: 'include'
      });
      
      console.log(`Chart response status: ${response.status}`);
      
      if (response.ok) {
        const data = await response.json();
        console.log(`Chart data received:`, data);
        // Update the specific stock in watchlist with chart data
        setWatchlistData(prev => {
          if (!prev) return prev;
          
          const updatedStocks = prev.stocks.map(stock => 
            stock.symbol === symbol 
              ? { ...stock, [`chart_data_${period}`]: data.chart_data }
              : stock
          );
          
          console.log(`Updated stock data for ${symbol}:`, updatedStocks.find(s => s.symbol === symbol));
          
          return { ...prev, stocks: updatedStocks };
        });
      } else {
        const errorData = await response.text();
        console.error(`Failed to load chart for ${symbol}:`, response.status, errorData);
      }
    } catch (error) {
      console.error(`Failed to load chart for ${symbol}:`, error);
    }
  };

  const updatePosition = async (symbol: string, quantity: number, price?: number) => {
    try {
      const params = new URLSearchParams({
        symbol: symbol,
        quantity: quantity.toString()
      });
      
      if (price !== undefined) {
        params.append('purchase_price', price.toString());
      }
      
      const response = await fetch(`${API_BASE_URL}/stock/watchlist/update?${params}`, {
        method: 'PUT',
        credentials: 'include'
      });
      
      if (response.ok) {
        loadWatchlist(); // Refresh the watchlist
        loadMarketAssistant(); // Refresh market assistant
        setEditingPosition(null); // Exit edit mode
      } else {
        const error = await response.json();
        alert(error.detail || 'Failed to update position');
      }
    } catch (error) {
      console.error('Failed to update position:', error);
      alert('Failed to update position');
    }
  };

  const removeStock = async (symbol: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/stock/watchlist/remove?symbol=${symbol}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      
      if (response.ok) {
        loadWatchlist(); // Refresh the watchlist
      }
    } catch (error) {
      console.error('Failed to remove stock:', error);
    }
  };

  const getAIInsight = async (symbol: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/stock/ai-insight/${symbol}`, {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        
        // Update the stock with AI insight
        setWatchlistData(prev => {
          if (!prev) return prev;
          
          const updatedStocks = prev.stocks.map(stock => 
            stock.symbol === symbol 
              ? { ...stock, ai_insight: data.insight }
              : stock
          );
          
          return { ...prev, stocks: updatedStocks };
        });
        
        // Expand the insight
        setExpandedInsights(prev => new Set([...prev, symbol]));
      }
    } catch (error) {
      console.error('Failed to get AI insight:', error);
    }
  };

  if (!watchlistData) {
    return (
      <div className="space-y-6 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
            <p>Loading your watchlist...</p>
          </div>
        </div>
      </div>
    );
  }

  // Handle empty watchlist
  if (watchlistData.stocks.length === 0) {
    return (
      <div className="space-y-6 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1>Stock Watchlist</h1>
            <p className="text-muted-foreground mt-1">
              Track your favorite stocks with AI insights
            </p>
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Enter symbol (e.g., AAPL)"
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addStock()}
              className="w-40"
            />
            <Button onClick={addStock} disabled={isAddingStock}>
              <Plus className="w-4 h-4 mr-2" />
              Add Stock
            </Button>
          </div>
        </div>

        {/* Empty State */}
        <Card className="py-16">
          <CardContent className="text-center">
            <TrendingUp className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Your watchlist is empty</h3>
            <p className="text-muted-foreground mb-6">
              Start tracking stocks by adding symbols to your watchlist. You can add popular stocks like AAPL, GOOGL, MSFT, or TSLA.
            </p>
            <div className="flex justify-center gap-2">
              <Button onClick={() => { setNewSymbol("AAPL"); }} variant="outline">
                Add AAPL
              </Button>
              <Button onClick={() => { setNewSymbol("GOOGL"); }} variant="outline">
                Add GOOGL
              </Button>
              <Button onClick={() => { setNewSymbol("MSFT"); }} variant="outline">
                Add MSFT
              </Button>
              <Button onClick={() => { setNewSymbol("TSLA"); }} variant="outline">
                Add TSLA
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalChangePercent = watchlistData.total_gain_loss_percent;

  return (
    <div className="space-y-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1>Stock Watchlist</h1>
          <p className="text-muted-foreground mt-1">
            Track your favorite stocks with AI insights
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadWatchlist} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          {onPushToCopilot && (
            <Button 
              variant="outline" 
              onClick={() => {
                if (watchlistData) {
                  onPushToCopilot(watchlistData, 'Stock Portfolio');
                }
              }}
              disabled={!watchlistData}
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Send to AI
            </Button>
          )}
          <div className="flex gap-2">
            <Input
              placeholder="Symbol (e.g., AAPL)"
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addStock()}
              className="w-32"
            />
            <Input
              placeholder="Shares"
              value={newQuantity}
              onChange={(e) => setNewQuantity(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addStock()}
              className="w-24"
              type="number"
            />
            <Input
              placeholder="Price"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addStock()}
              className="w-24"
              type="number"
              step="0.01"
            />
            <Button onClick={addStock} disabled={isAddingStock}>
              <Plus className="w-4 h-4 mr-2" />
              Add Stock
            </Button>
          </div>
        </div>
      </div>

      {/* Portfolio Overview */}
      <Card className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm opacity-90 mb-1">Portfolio Value</div>
              <div className="text-3xl">${watchlistData.total_value.toFixed(2)}</div>
              <div className="text-sm opacity-75">
                Cost Basis: ${watchlistData.total_cost_basis.toFixed(2)}
              </div>
            </div>
            <div className="text-right">
              <div className={`flex items-center gap-2 text-2xl ${
                watchlistData.total_gain_loss >= 0 ? '' : 'opacity-90'
              }`}>
                {watchlistData.total_gain_loss >= 0 ? (
                  <TrendingUp className="w-6 h-6" />
                ) : (
                  <TrendingDown className="w-6 h-6" />
                )}
                <span>{watchlistData.total_gain_loss >= 0 ? '+' : ''}${watchlistData.total_gain_loss.toFixed(2)}</span>
              </div>
              <div className="text-sm opacity-90">
                {totalChangePercent >= 0 ? '+' : ''}{totalChangePercent.toFixed(2)}%
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Market Assistant */}
      {marketAssistant && (
        <Card className="bg-accent">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-primary flex-shrink-0 mt-1" />
              <div>
                <h4 className="mb-2">AI Market Assistant</h4>
                <div className="flex gap-4 text-sm">
                  <span>Portfolio: ${marketAssistant.portfolio_value.toFixed(2)}</span>
                  <span>Positions: {marketAssistant.positions_held}</span>
                  <span>Tracking: {marketAssistant.stocks_tracked}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Simple AI Market Summary for empty/watchlist-only portfolios */}
      {!marketAssistant && watchlistData.stocks.length > 0 && (
        <Card className="bg-accent">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-primary flex-shrink-0 mt-1" />
              <div>
                <h4 className="mb-2">AI Market Assistant</h4>
                <div className="flex gap-4 text-sm">
                  <span>Portfolio: $0.00</span>
                  <span>Positions: 0</span>
                  <span>Tracking: {watchlistData.stocks.length}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stocks Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {watchlistData.stocks.map((stock) => {
          const currentPeriod = chartPeriod[stock.symbol] || '1m';
          
          // Get enhanced chart data for the current period
          const enhancedData = stock[`chart_data_${currentPeriod}` as keyof Stock] as {date: string, price: number}[];
          
          // Debug logging
          console.log(`Stock: ${stock.symbol}`);
          console.log(`Current period: ${currentPeriod}`);
          console.log(`Chart data key: chart_data_${currentPeriod}`);
          console.log(`Enhanced data:`, enhancedData);
          console.log(`Enhanced data length:`, enhancedData?.length);
          console.log(`First few data points:`, enhancedData?.slice(0, 3));

          return (
            <Card key={stock.symbol} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {stock.symbol}
                      <Badge variant="outline">{stock.name}</Badge>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => startEditingPosition(stock)}
                        className="h-6 w-6 p-0 ml-1"
                        title="Edit position"
                      >
                        <Edit3 className="w-3 h-3" />
                      </Button>
                    </CardTitle>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl">${stock.price.toFixed(2)}</div>
                    <div className={`flex items-center gap-1 text-sm ${
                      stock.change >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {stock.change >= 0 ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      <span>
                        {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)} 
                        ({stock.change_percent >= 0 ? '+' : ''}{stock.change_percent.toFixed(2)}%)
                      </span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Two-column layout for larger stocks */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                  {/* Left column - Chart and basic info */}
                  <div className="xl:col-span-2 space-y-4">
                    {/* Chart with period selector */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-medium">Price Chart</div>
                        <div className="flex bg-muted rounded p-1">
                          {['1m', '3m', 'ytd'].map((period) => (
                            <Button
                              key={period}
                              size="sm"
                              variant={currentPeriod === period ? "default" : "ghost"}
                              onClick={() => {
                                setChartPeriod(prev => ({...prev, [stock.symbol]: period}));
                                loadStockChart(stock.symbol, period);
                              }}
                              className="h-6 px-2 text-xs"
                            >
                              {period.toUpperCase()}
                            </Button>
                          ))}
                        </div>
                      </div>
                      <div className="h-48 bg-background rounded border">
                        {enhancedData && enhancedData.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart 
                              data={enhancedData}
                              margin={{ top: 15, right: 15, left: 15, bottom: 15 }}
                            >
                              <XAxis 
                                dataKey="date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 10, fill: '#6b7280' }}
                                tickFormatter={(value) => {
                                  const date = new Date(value);
                                  return `${date.getMonth() + 1}/${date.getDate()}`;
                                }}
                                interval="preserveStartEnd"
                              />
                              <YAxis 
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 10, fill: '#6b7280' }}
                                tickFormatter={(value) => `$${value.toFixed(0)}`}
                                domain={['dataMin - 5', 'dataMax + 5']}
                              />
                              <Line 
                                type="monotone" 
                                dataKey="price" 
                                stroke={stock.change >= 0 ? '#22c55e' : '#ef4444'}
                                strokeWidth={2}
                                dot={false}
                                connectNulls
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-xs">
                            <div>Click {currentPeriod.toUpperCase()} to load chart data</div>
                            <div className="mt-1">Data: {enhancedData ? `${enhancedData.length} points` : 'none'}</div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Stock Details with Position Info */}
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Volume:</span>
                          <span className="ml-1">{stock.volume.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Market Cap:</span>
                          <span className="ml-1">${(stock.market_cap / 1e9).toFixed(1)}B</span>
                        </div>
                      </div>
                      
                      {/* Position Information */}
                      {editingPosition === stock.symbol ? (
                        // Edit Mode
                        <div className="p-3 bg-muted rounded-lg space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="text-sm font-medium">Edit Position</div>
                            <div className="flex bg-background rounded p-1">
                              <Button
                                size="sm"
                                variant={editMode === "shares" ? "default" : "ghost"}
                                onClick={() => setEditMode("shares")}
                                className="h-6 px-2 text-xs"
                              >
                                Shares
                              </Button>
                              <Button
                                size="sm"
                                variant={editMode === "total" ? "default" : "ghost"}
                                onClick={() => setEditMode("total")}
                                className="h-6 px-2 text-xs"
                              >
                                Total $
                              </Button>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 gap-3">
                            {editMode === "shares" ? (
                              <div>
                                <label className="text-xs text-muted-foreground block mb-1">Shares</label>
                                <Input
                                  value={editQuantity}
                                  onChange={(e) => handleQuantityChange(e.target.value, stock.price)}
                                  type="number"
                                  step="0.001"
                                  className="h-8"
                                  placeholder="0"
                                />
                              </div>
                            ) : (
                              <div>
                                <label className="text-xs text-muted-foreground block mb-1">Total Value ($)</label>
                                <Input
                                  value={editTotalValue}
                                  onChange={(e) => handleTotalValueChange(e.target.value, stock.price)}
                                  type="number"
                                  step="0.01"
                                  className="h-8"
                                  placeholder="0.00"
                                />
                                <div className="text-xs text-muted-foreground mt-1">
                                  ≈ {editQuantity} shares @ ${stock.price.toFixed(2)}
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={savePosition} className="flex-1">
                              <Check className="w-4 h-4 mr-1" />
                              Save
                            </Button>
                            <Button size="sm" variant="outline" onClick={cancelEditing}>
                              <XIcon className="w-4 h-4 mr-1" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        // Display Mode - Show position info if user has shares
                        stock.quantity > 0 && (
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <span className="text-muted-foreground">Shares:</span>
                              <span className="ml-1">{stock.quantity}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Position Value:</span>
                              <span className="ml-1">${stock.position_value.toFixed(2)}</span>
                            </div>
                            <div className={`col-span-2 ${
                              stock.position_gain_loss >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              <span className="text-muted-foreground">P&L:</span>
                              <span className="ml-1">
                                {stock.position_gain_loss >= 0 ? '+' : ''}${stock.position_gain_loss.toFixed(2)} 
                                ({stock.position_gain_loss_percent >= 0 ? '+' : ''}{stock.position_gain_loss_percent.toFixed(1)}%)
                              </span>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  {/* Right column - Stock News */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium">Stock News</div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => loadStockNews(stock.symbol)}
                        className="h-6 px-2 text-xs"
                      >
                        <RefreshCw className="w-3 h-3 mr-1" />
                        Refresh
                      </Button>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {stockNews[stock.symbol]?.slice(0, 3).map((newsItem, index) => (
                        <div key={index} className="p-2 bg-muted rounded text-xs">
                          <div className="font-medium line-clamp-2 mb-1">{newsItem.title}</div>
                          <div className="text-muted-foreground">{newsItem.time}</div>
                          <div className="text-xs mt-1 text-primary">{newsItem.impact}</div>
                        </div>
                      )) || (
                        <div className="text-xs text-muted-foreground text-center py-4">
                          Click refresh to load {stock.symbol} news
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* AI Insight */}
                {stock.ai_insight ? (
                  <div className="bg-muted p-3 rounded-lg">
                    <div className="flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs mb-1">AI Insight</div>
                        <p className="text-sm text-muted-foreground">
                          {stock.ai_insight}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Button 
                    variant="outline" 
                    onClick={() => getAIInsight(stock.symbol)}
                    className="w-full"
                    size="sm"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Get AI Insight
                  </Button>
                )}

                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" size="sm">
                    View Details
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => removeStock(stock.symbol)}
                    className="text-red-600 hover:text-red-700"
                  >
                    Remove
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Market News */}
      <Card>
        <CardHeader>
          <CardTitle>Market News & Analysis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {news.map((item, index) => (
            <div key={index} className="flex items-start justify-between p-3 bg-muted rounded-lg hover:bg-accent transition-colors cursor-pointer">
              <div className="flex-1">
                <h4 className="mb-1">{item.title}</h4>
                <p className="text-sm text-muted-foreground">{item.impact}</p>
              </div>
              <div className="text-sm text-muted-foreground whitespace-nowrap ml-4">
                {item.time}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="text-center text-sm text-muted-foreground">
        Last updated: {new Date(watchlistData.last_updated).toLocaleTimeString()}
      </div>
    </div>
  );
}
