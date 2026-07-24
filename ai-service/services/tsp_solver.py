"""
TSP Solver using Google OR-Tools.
=================================
Solves the Traveling Salesperson Problem (TSP) for logistics route optimization.

Algorithm:
- Distance matrix computed locally via Haversine formula (no external API).
- OR-Tools RoutingModel with PATH_CHEAPEST_ARC first-solution strategy.
- GUIDED_LOCAL_SEARCH metaheuristic for refinement.
- Static time limit: 5 seconds.

Fuel estimation:
- Average truck consumption: 4 km/L (Indonesian logistics average).
- Average truck speed: 40 km/h (mixed urban + highway).
"""

import math
from dataclasses import dataclass

from ortools.constraint_solver import pywrapcp, routing_enums_pb2

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
EARTH_RADIUS_KM = 6_371.0
AVG_SPEED_KMH = 40.0       # Average truck speed (mixed road conditions)
AVG_FUEL_KM_PER_L = 4.0    # Average fuel consumption: 1 liter per 4 km
SOLVER_TIME_LIMIT_S = 5     # OR-Tools solver time limit in seconds


@dataclass
class SolverResult:
    """Result returned by the TSP solver."""

    ordered_indices: list[int]   # Indices into the original location list (0 = origin)
    total_distance_km: float


# ---------------------------------------------------------------------------
# Haversine distance (local computation — no external API)
# ---------------------------------------------------------------------------

def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """
    Calculate the great-circle distance between two points on Earth
    using the Haversine formula.  Returns distance in kilometres.
    """
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lng / 2) ** 2
    )
    return EARTH_RADIUS_KM * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def build_distance_matrix(
    coords: list[tuple[float, float]],
) -> list[list[int]]:
    """
    Build a symmetric distance matrix from a list of (lat, lng) tuples.
    Distances are in **metres** (integers) because OR-Tools works best
    with integer cost values.
    """
    n = len(coords)
    matrix: list[list[int]] = []
    for i in range(n):
        row: list[int] = []
        for j in range(n):
            if i == j:
                row.append(0)
            else:
                km = _haversine_km(coords[i][0], coords[i][1], coords[j][0], coords[j][1])
                row.append(int(km * 1_000))  # convert to metres for OR-Tools precision
        matrix.append(row)
    return matrix


# ---------------------------------------------------------------------------
# OR-Tools TSP Solver
# ---------------------------------------------------------------------------

def solve_tsp(coords: list[tuple[float, float]]) -> SolverResult:
    """
    Solve the Travelling Salesperson Problem for the given coordinates.

    Parameters
    ----------
    coords : list of (lat, lng) tuples.
             Index 0 is always the origin/depot.

    Returns
    -------
    SolverResult with the optimal visit order and total distance.
    """
    n = len(coords)

    # Edge case: only origin + 1 destination → trivial route
    if n <= 2:
        total_km = _haversine_km(*coords[0], *coords[1]) if n == 2 else 0.0
        return SolverResult(
            ordered_indices=list(range(n)),
            total_distance_km=round(total_km, 2),
        )

    distance_matrix = build_distance_matrix(coords)

    # OR-Tools routing setup
    manager = pywrapcp.RoutingIndexManager(n, 1, 0)  # 1 vehicle, depot=0
    routing = pywrapcp.RoutingModel(manager)

    def distance_callback(from_index: int, to_index: int) -> int:
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return distance_matrix[from_node][to_node]

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    # Search parameters
    search_params = pywrapcp.DefaultRoutingSearchParameters()
    search_params.first_solution_strategy = (
        routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    )
    search_params.local_search_metaheuristic = (
        routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    )
    search_params.time_limit.seconds = SOLVER_TIME_LIMIT_S

    # Solve
    solution = routing.SolveWithParameters(search_params)

    if solution is None:
        # Fallback: return original order if solver fails
        total_km = sum(
            _haversine_km(*coords[i], *coords[i + 1]) for i in range(n - 1)
        )
        return SolverResult(
            ordered_indices=list(range(n)),
            total_distance_km=round(total_km, 2),
        )

    # Extract ordered route from solution
    ordered: list[int] = []
    index = routing.Start(0)
    total_distance_m = 0
    while not routing.IsEnd(index):
        node = manager.IndexToNode(index)
        ordered.append(node)
        previous_index = index
        index = solution.Value(routing.NextVar(index))
        total_distance_m += routing.GetArcCostForVehicle(previous_index, index, 0)

    total_km = total_distance_m / 1_000.0

    return SolverResult(
        ordered_indices=ordered,
        total_distance_km=round(total_km, 2),
    )


import random

def get_traffic_status(start_name: str, end_name: str) -> str:
    """Mock traffic status for a route segment."""
    end_lower = end_name.lower()
    
    # Proposal requirement: 'congested' (macet Bakauheni)
    if "bakauheni" in end_lower:
        return "congested"
        
    # 'warning' (renovasi jalan) or 'clear' randomly, heavily weighted to clear
    return random.choices(["clear", "warning", "congested"], weights=[70, 20, 10])[0]

# ---------------------------------------------------------------------------
# Fuel estimation helpers
# ---------------------------------------------------------------------------

def estimate_fuel_saved(optimized_km: float, naive_km: float) -> tuple[float, float]:
    """
    Compare optimized route distance with naive (input-order) distance.

    Returns
    -------
    (fuel_saved_liters, fuel_saved_pct)
    """
    if naive_km <= 0:
        return 0.0, 0.0

    saved_km = naive_km - optimized_km
    saved_liters = saved_km / AVG_FUEL_KM_PER_L
    saved_pct = (saved_km / naive_km) * 100

    return round(max(saved_liters, 0.0), 2), round(max(saved_pct, 0.0), 2)


def naive_route_distance(coords: list[tuple[float, float]]) -> float:
    """Total distance if destinations are visited in the original input order (including return)."""
    total = 0.0
    n = len(coords)
    for i in range(n - 1):
        total += _haversine_km(*coords[i], *coords[i + 1])
    
    # Add return to origin to match OR-Tools closed loop
    if n > 1:
        total += _haversine_km(*coords[-1], *coords[0])
        
    return round(total, 2)
