//===============================
// Choropleth Map of Australia
//===============================
// **Set up SVG and Projection
//==============================
const width = 900;
const height = 800;
let tooltipEnabled = true;
let bubbleTooltipEnabled = true;

const svg = d3.select("#australiaStatesMap")
    .append("svg")
    .attr("width", "100%")
    .attr("height", height)
    .attr("viewBox", `0 0 ${width} ${height}`)
    .style("max-width", `1100px`)
    .style("height", "auto");

const gMap = svg.append("g").attr("class", "g-map"); // group for zooming

// ===============================
// Zoom behavior setup
// ===============================
const zoom = d3.zoom()
    .scaleExtent([1, 8])
    .on("zoom", zoomed);

svg.call(zoom);

function zoomed(event) {
    const { transform } = event;
    gMap.attr("transform", transform);
    gMap.attr("stroke-width", 1 / transform.k);
    tooltip.style("opacity", 0);

    const threshold = 1.5;
    if (transform.k >= threshold) {
        svg.selectAll(".bubble, .bubble-text")
            .transition().duration(200).style("opacity", 0);
    } else {
        svg.selectAll(".bubble-text")
            .transition().duration(200).style("opacity", 1);
        svg.selectAll(".bubble")
            .transition().duration(200).style("opacity", 0.9);
    }
}

const projection = d3.geoMercator()
    .center([133, -27])
    .scale(1000)
    .translate([width / 2, height / 2]);

const path = d3.geoPath().projection(projection);   // convert geojson to svg paths

const tooltip = d3.select("body")
    .append("div")
    .attr("class", "map-tooltip");

// Map abbreviations to full state names
const stateNameMap = {
    "NSW": "New South Wales",
    "VIC": "Victoria",
    "QLD": "Queensland",
    "SA": "South Australia",
    "WA": "Western Australia",
    "TAS": "Tasmania",
    "NT": "Northern Territory",
    "ACT": "Australian Capital Territory"
};

// Function to get state abbreviation from full name
function getStateAbbr(fullName) {
    return Object.keys(stateNameMap)
        .find(key => stateNameMap[key].toLowerCase() === fullName.trim().toLowerCase());
}

// Rough centroids for bubble positioning
const stateCentroids = {
    "NSW": [151, -33],
    "VIC": [145, -37],
    "QLD": [143, -21],
    "SA": [137, -30],
    "WA": [121, -25],
    "TAS": [147, -42],
    "NT": [133, -19],
    "ACT": [149, -35]
};

// ==============================
// Load GeoJSON + Data
// ==============================
Promise.all([
    d3.json("data/australian-states.json"),
    d3.csv("data/dataset1-cleaned-map.csv"),  // fines data
    d3.csv("data/dataset2-cleaned-map.csv")   // crashes data
]).then(([geoData, finesData, crashData]) => {
    // Aggregate fines by state
    const finesByState = d3.rollup(
        finesData,
        v => d3.sum(v, d => +d.FINES),
        d => d.JURISDICTION
    );

    // Aggregate crash counts by state
    const crashesByState = d3.rollup(
        crashData,
        v => v.length,
        // Convert the full state name to abbreviation
        d => {
            const stateName = d.State.trim().toLowerCase();
            const abbr = Object.keys(stateNameMap).find(
                key => stateNameMap[key].toLowerCase() === stateName
            );
            return abbr || d.State; // fallback to raw name if not found
        }
    );

    console.log("Crashes by state (debug):", Array.from(crashesByState.entries()));

    // ============================
    // Compute national totals
    // ============================
    const totalFines = d3.sum(Array.from(finesByState.values()));
    const totalCrashes = d3.sum(Array.from(crashesByState.values()));

    // Reference to zoom info box
    const zoomInfoBox = d3.select("#zoomInfoBox");

    // Discrete color scale using 7 shades of blue
    const colorScale = d3.scaleQuantize()
        .domain([0, d3.max(Array.from(finesByState.values()))])  // min-max of fines
        .range(d3.schemeBlues[7].slice(1)); // 6 discrete blue shades

    // ==================
    // Draw the map
    // ==================
    const states = gMap.selectAll(".state")
        .data(geoData.features)
        .join("path")
        .attr("class", "state")
        .attr("d", path)
        .attr("fill", d => {
            const abbr = getStateAbbr(d.properties.STATE_NAME);
            return colorScale(finesByState.get(abbr) || 0);
        })
        .on("dblclick", clicked) // add double click-to-zoom handler 

        // Tooltip
        .on("mouseover", (event, d) => {
            if (!tooltipEnabled) return;
            const abbr = getStateAbbr(d.properties.STATE_NAME);
            const fines = finesByState.get(abbr) || 0;
            const crashes = crashesByState.get(abbr) || 0;

            tooltip.transition().duration(200).style("opacity", 0.9);
            tooltip.html(
                `<strong>${d.properties.STATE_NAME}</strong><br>
                Fines: ${fines}`
            )
                .style("left", (event.pageX + 10) + "px")
                .style("top", (event.pageY - 28) + "px");
        })
        .on("mousemove", (event, d) => {
            tooltip
                .style("left", (event.pageX + 10) + "px")
                .style("top", (event.pageY - 28) + "px");
        })
        .on("mouseout", () => {
            if (!tooltipEnabled) return;
            tooltip.transition().duration(300).style("opacity", 0)
        });

    // ============================
    // Draw bubbles for fatal crashes
    // ============================
    const bubbleScale = d3.scaleSqrt()
        .domain([0, d3.max(Array.from(crashesByState.values()))])
        .range([5, 40]);

    svg.selectAll(".bubble")
        .data(Array.from(crashesByState.entries()))
        .join("circle")
        .attr("class", "bubble")
        .attr("cx", d => projection(stateCentroids[d[0]])[0])
        .attr("cy", d => projection(stateCentroids[d[0]])[1])
        .attr("r", d => bubbleScale(d[1]))

    // Number in the bubble
    svg.selectAll(".bubble-text")
        .data(Array.from(crashesByState.entries()))
        .join("text")
        .attr("class", "bubble-text")
        .attr("x", d => projection(stateCentroids[d[0]])[0])
        .attr("y", d => projection(stateCentroids[d[0]])[1] + 4)
        .text(d => d[1])
        .attr("text-anchor", "middle")
        .attr("font-size", "15px")
        .attr("fill", "white")
        .style("pointer-events", "none"); // make text not intercept mouse events for bubbles

    // ============================
    // Bubble hover effect
    // ============================
    const bubbleTooltip = d3.select("body")
        .append("div")
        .attr("class", "map-tooltip");

    const bubbleMouseover = function (event, d) {
        if (!bubbleTooltipEnabled) return;
        d3.select(this)
            .transition()
            .duration(150);

        bubbleTooltip.transition().duration(200).style("opacity", 1);
    };

    const bubbleMousemove = function (event, d) {
        if (!bubbleTooltipEnabled) return;
        bubbleTooltip
            .html(`Fatal Crashes:<br> <strong>${d[0]} - ${d[1]}</strong>`)
            .style("left", (event.pageX + 10) + "px")
            .style("top", (event.pageY - 28) + "px");
    };

    const bubbleMouseleave = function (event, d) {
        if (!bubbleTooltipEnabled) return;
        d3.select(this)
            .transition()
            .duration(150);
        bubbleTooltip.transition().duration(300).style("opacity", 0);
    };

    // Attach the hover effect to bubbles
    svg.selectAll(".bubble")
        .on("mouseover", bubbleMouseover)
        .on("mousemove", bubbleMousemove)
        .on("mouseleave", bubbleMouseleave);


    // =============================================================
    // *** Zoom helper functions (clicked / reset / zoomed) ***
    // ==============================================================
    function clicked(event, d) {
        // Prevent svg click handler from immediately resetting
        event.stopPropagation();
        tooltip.style("opacity", 0);
        tooltipEnabled = false; // disable while zoomed in
        bubbleTooltip.style("opacity", 0);  // hide bubble tooltip
        bubbleTooltipEnabled = false;

        const [[x0, y0], [x1, y1]] = path.bounds(d);    // Compute bounds of the clicked state in pixel space

        d3.select(this).style("stroke", "#ff4444"); // highlight stroke for clicked state

        // Compute target transform: center the state and scale so it fits
        const scale = Math.min(8, 0.9 / Math.max((x1 - x0) / width, (y1 - y0) / height));
        const translateX = (width / 2) - scale * ((x0 + x1) / 2);
        const translateY = (height / 2) - scale * ((y0 + y1) / 2);

        svg.transition().duration(750).call(
            zoom.transform,
            d3.zoomIdentity.translate(translateX, translateY).scale(scale),
            d3.pointer(event, svg.node())
        );

        // ================================
        // Show multi-line info directly on map
        // ================================
        const abbr = getStateAbbr(d.properties.STATE_NAME);
        const fines = finesByState.get(abbr) || 0;
        const crashes = crashesByState.get(abbr) || 0;
        const fineShare = ((fines / totalFines) * 100).toFixed(1);
        const crashShare = ((crashes / totalCrashes) * 100).toFixed(1);

        // Get mouse click position
        const [mouseX, mouseY] = d3.pointer(event, svg.node());

        // Show side info box
        zoomInfoBox
            .style("display", "block")
            .style("left", (mouseX + 5) + "px")  // offset a bit
            .style("top", (Math.max(100, mouseY)) + "px")
            .html(`
            <strong>${d.properties.STATE_NAME} (${abbr})</strong><br>
            <hr>
            <span id="zoomInfoContent">
                ${fines.toLocaleString()} | ${crashes.toLocaleString()}
            </span><br>
            <strong>Fines:</strong> ${fines.toLocaleString()} (${fineShare}% of national)<br>
            <strong>Fatal Crashes:</strong> ${crashes.toLocaleString()} (${crashShare}% of national)<br>
        `);

        // Fade out bubbles immediately when zooming in
        svg.selectAll(".bubble, .bubble-text")
            .transition().duration(400).style("opacity", 0);
    }

    function reset() {
        // // Remove any highlight
        states.style("stroke", "#fff");
        svg.transition().duration(750).call(
            zoom.transform,
            d3.zoomIdentity,
            d3.zoomTransform(svg.node()).invert([width / 2, height / 2])
        );
        // Fade bubbles back in
        svg.selectAll(".bubble-text")
            .transition().duration(400).style("opacity", 1);
        svg.selectAll(".bubble")
            .transition().duration(400).style("opacity", 0.9);

        zoomInfoBox.style("display", "none");

        tooltipEnabled = true;
        bubbleTooltipEnabled = true;
    }

    // Reset zoom on background click
    svg.on("click", () => {
        reset();
    });

    d3.select("#resetZoomBtn").on("click", () => reset());
    // ==================
    // Legend
    // ==================
    const legendWidth = 350;
    const legendHeight = 15;
    const legendX = 40;
    const legendY = height - 90;

    const n = colorScale.range().length; // number of discrete colors

    // Draw rectangles for each color step
    colorScale.range().forEach((color, i) => {
        const x = legendX + (legendWidth / n) * i;
        svg.append("rect")
            .attr("x", x)
            .attr("y", legendY)
            .attr("width", legendWidth / n)
            .attr("height", legendHeight)
            .attr("fill", color)
            .attr("stroke", "#ccc");
    });

    // Get all fines values
    const finesValues = Array.from(finesByState.values());

    // For each color bin, get its range and display as a label
    colorScale.range().forEach((color, i) => {
        const [min, max] = colorScale.invertExtent(color);
        const x = legendX + (legendWidth / n) * i + (legendWidth / n) / 2;

        // Format min and max: show '0' for zero
        const minLabel = min === 0 ? '0' : d3.format(".2s")(min);
        const maxLabel = max === 0 ? '0' : d3.format(".2s")(max);

        svg.append("text")
            .attr("x", x)
            .attr("y", legendY + legendHeight + 18)
            .attr("text-anchor", "middle")
            .style("font-size", "11px")
            .style("fill", "#333")
            .text(`${minLabel}-${maxLabel}`);
    });

    svg.append("text")
        .attr("x", legendX)
        .attr("y", legendY - 5)
        .attr("text-anchor", "start")
        .style("font-size", "16px")
        .style("fill", "#0D3B66")
        .text("Seatbelt Fines");
});
