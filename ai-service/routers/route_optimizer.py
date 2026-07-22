"""
Router for the Route Optimization endpoint.
POST /optimize-route
"""

from fastapi import APIRouter, HTTPException

from schemas.route_schema import (
    Location,
    RouteOptimizeRequest,
    RouteOptimizeResponse,
    RouteStop,
)
from services.tsp_solver import (
    AVG_SPEED_KMH,
    solve_tsp,
    naive_route_distance,
    estimate_fuel_saved,
)

router = APIRouter(tags=["Route Optimization"])


@router.post(
    "/optimize-route",
    response_model=RouteOptimizeResponse,
    summary="Optimize delivery route using AI (TSP solver)",
    description=(
        "Receives an origin and list of destinations, then computes the most "
        "efficient delivery route using Google OR-Tools TSP solver with a "
        "Haversine-based local distance matrix."
    ),
)
async def optimize_route(payload: RouteOptimizeRequest) -> RouteOptimizeResponse:
    """
    Core route optimization endpoint.

    Flow:
    1. Build coordinate list (origin first, then destinations).
    2. Compute naive (input-order) distance for fuel-saving comparison.
    3. Run OR-Tools TSP solver.
    4. Calculate fuel savings vs naive route.
    5. Return ordered sequence + metrics.
    """

    # --- 1. Build coordinate list -------------------------------------------
    all_locations: list[Location] = [payload.origin] + list(payload.destinations)
    coords: list[tuple[float, float]] = [
        (loc.lat, loc.lng) for loc in all_locations
    ]

    # --- 2. Naive distance (for fuel-saving comparison) ----------------------
    naive_km = naive_route_distance(coords)

    # --- 3. Solve TSP --------------------------------------------------------
    try:
        result = solve_tsp(coords)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Route optimization failed: {exc}",
        ) from exc

    # --- 4. Fuel savings -----------------------------------------------------
    fuel_saved_l, fuel_saved_pct = estimate_fuel_saved(result.total_distance_km, naive_km)

    # --- 5. Build response ---------------------------------------------------
    optimal_sequence: list[RouteStop] = []
    for order_num, idx in enumerate(result.ordered_indices, start=1):
        loc = all_locations[idx]
        optimal_sequence.append(
            RouteStop(
                order=order_num,
                name=loc.name,
                type="origin" if idx == 0 else "destination",
                lat=loc.lat,
                lng=loc.lng,
            )
        )

    estimated_hours = round(result.total_distance_km / AVG_SPEED_KMH, 2)

    return RouteOptimizeResponse(
        optimal_sequence=optimal_sequence,
        total_distance_km=result.total_distance_km,
        estimated_time_hours=estimated_hours,
        fuel_saved_liters=fuel_saved_l,
        fuel_saved_pct=fuel_saved_pct,
    )
