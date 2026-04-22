// =======================================================
// Annual Australian Road Deaths (Two-Lines Version)
// =======================================================

// Load data
d3.csv("data/Dataset2-MonthlyLine.csv", d3.autoType).then(data => {
    console.log("Annual Australian Road Deaths data", data);

    // Aggregate fatalities by year
    const annualData = d3.rollups(
        data,
        v => ({
            Total_Fatalities: d3.sum(v, d => d.Number_Fatalities_Sum),
            Total_Fatal_Crashes: d3.sum(v, d => d.Number_Fatal_Crashes_Sum)
        }),
        d => d.Year
    ).map(([Year, values]) => ({
        Year,
        Total_Fatalities: values.Total_Fatalities,
        Total_Fatal_Crashes: values.Total_Fatal_Crashes
    }));

    annualData.sort((a, b) => d3.ascending(a.Year, b.Year));

    drawAnnualLineChart(annualData);
});


// Draw the Annual Line Chart
// ==========================
const drawAnnualLineChart = (data) => {

    /*******************************/
    /*    Declare the constants    */
    /*******************************/
    const margin = { top: 80, right: 70, bottom: 60, left: 80 };
    const width = 1000;
    const height = 500;
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    /*******************************/
    /*    Append the containers    */
    /*******************************/
    const svg = d3.select("#annual-line-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);

    const innerChart = svg.append("g")
        .attr("transform", `translate(${margin.left}, ${margin.top})`);

    /****************************/
    /*    Declare the scales    */
    /****************************/
    const xScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.Year))
        .range([0, innerWidth]);

    //** Shared fixed domain for both lines
    const maxY = d3.max(data, d => Math.max(d.Total_Fatalities, d.Total_Fatal_Crashes)); //**
    const yScale = d3.scaleLinear() //**
        .domain([0, Math.ceil(maxY / 100) * 100]) //**
        .range([innerHeight, 0]); //**

    /***************************/
    /*     Append the axes     */
    /***************************/
    const bottomAxis = d3.axisBottom(xScale)
        .tickFormat(d3.format("d"))
        .ticks(data.length);

    innerChart.append("g")
        .attr("class", "axis-x")
        .attr("transform", `translate(0, ${innerHeight})`)
        .call(bottomAxis);

    const leftAxis = d3.axisLeft(yScale)
        .tickValues([0, 200, 400, 600, 800, 1000, 1200, 1300]); //** keep 1300 visible always
    innerChart.append("g")
        .attr("class", "axis-y")
        .call(leftAxis);

    d3.selectAll(".axis-x text, .axis-y text")
        .style("font-family", "Roboto, sans-serif")
        .style("font-size", "15px");

    /*********************************************/
    /*         Add axis labels & title           */
    /*********************************************/
    const yLabel = svg.append("text")
        .text("Total Number of Fatalities & Crashes") //**
        .attr("x", 10)
        .attr("y", 50)
        .attr("font-size", "1.2em");

    svg.append("text")
        .text("Year")
        .attr("x", width / 2)
        .attr("y", height - 5)
        .attr("text-anchor", "middle")
        .attr("font-size", "1.2em");

    // svg.append("text")
    //     .attr("x", width / 2)
    //     .attr("y", 30)
    //     .attr("text-anchor", "middle")
    //     .attr("font-size", "1.8em")
    //     .attr("font-weight", "bold")
    //     .text("Annual Australian Road Deaths");

    /*********************************************/
    /*              Draw both lines              */
    /*********************************************/
    const colorFatalities = "#75485E"; //**
    const colorCrashes = "#C98986"; //**

    const lineGenerator = d3.line()
        .x(d => xScale(d.Year))
        .curve(d3.curveCatmullRom);

    //** Total Fatalities Line
    const lineFatalities = innerChart.append("path")
        .datum(data)
        .attr("class", "line-fatalities") //**
        .attr("fill", "none")
        .attr("stroke", colorFatalities)
        .attr("stroke-width", 2.5)
        .attr("opacity", 1)
        .attr("d", lineGenerator.y(d => yScale(d.Total_Fatalities)));

    //** Total Fatal Crashes Line
    const lineCrashes = innerChart.append("path")
        .datum(data)
        .attr("class", "line-crashes") //**
        .attr("fill", "none")
        .attr("stroke", colorCrashes)
        .attr("stroke-width", 2.5)
        .attr("opacity", 0) // start hidden
        .attr("d", lineGenerator.y(d => yScale(d.Total_Fatal_Crashes)));

    /*********************************************/
    /*               Data Points                 */
    /*********************************************/
    const pointsFatalities = innerChart.selectAll(".point-fatalities") //**
        .data(data)
        .join("circle")
        .attr("class", "point-fatalities")
        .attr("r", 5)
        .attr("cx", d => xScale(d.Year))
        .attr("cy", d => yScale(d.Total_Fatalities))
        .attr("fill", colorFatalities)
        .attr("opacity", 1);

    const pointsCrashes = innerChart.selectAll(".point-crashes") //**
        .data(data)
        .join("circle")
        .attr("class", "point-crashes")
        .attr("r", 5)
        .attr("cx", d => xScale(d.Year))
        .attr("cy", d => yScale(d.Total_Fatal_Crashes))
        .attr("fill", colorCrashes)
        .attr("opacity", 0);

    /*********************************************/
    /*          Toggle Visibility Buttons        */
    /*********************************************/
    //** Toggle lines instead of metric switching
    d3.select("#fatalitiesBtn").on("click", () => { //**
        const visible = lineFatalities.attr("opacity") == 1;
        lineFatalities.transition().duration(500).attr("opacity", visible ? 0 : 1);
        pointsFatalities.transition().duration(500).attr("opacity", visible ? 0 : 1);
        setActiveButton("fatalitiesBtn", !visible);
    });

    d3.select("#crashesBtn").on("click", () => { //**
        const visible = lineCrashes.attr("opacity") == 1;
        lineCrashes.transition().duration(500).attr("opacity", visible ? 0 : 1);
        pointsCrashes.transition().duration(500).attr("opacity", visible ? 0 : 1);
        setActiveButton("crashesBtn", !visible);
    });

    //** Helper for active button state
    function setActiveButton(id, isActive) { //**
        d3.select(`#${id}`).classed("active", isActive);
    }

    /*********************************************/
    /*                   Legend                  */
    /*********************************************/
    //** Added simple legend
    const legend = innerChart.append("g") //**
        .attr("transform", `translate(${innerWidth - 65}, -20)`); //**

    legend.append("circle") //**
        .attr("cx", 0)
        .attr("cy", 0)
        .attr("r", 6)
        .attr("fill", colorFatalities);

    legend.append("text") //**
        .attr("x", 12)
        .attr("y", 5)
        .text("Total Fatalities")
        .style("font-size", "14px");

    legend.append("circle") //**
        .attr("cx", 0)
        .attr("cy", 25)
        .attr("r", 6)
        .attr("fill", colorCrashes);

    legend.append("text") //**
        .attr("x", 12)
        .attr("y", 30)
        .text("Total Fatal Crashes")
        .style("font-size", "14px");

    /*********************************************/
    /*                 Tooltip                   */
    /*********************************************/
    const tooltip = d3.select("body")  // define the tooltip variable
        .append("div")
        .attr("class", "tooltip")

    function handleTooltip(event, d, metric) {
        const point = d3.select(event.currentTarget);
        const visible = +point.attr("opacity") !== 0; // safer visibility check

        if (visible) {
            point.transition().duration(150).attr("r", 7);

            const prev = data.find(p => p.Year === d.Year - 1);
            // Calculate percentage change from previous year
            const change = prev
                ? ((d[metric] - prev[metric]) / prev[metric] * 100).toFixed(1)
                : "N/A";

            tooltip
                .html(
                    `<b>Year:</b> ${d.Year}<br>
            <b>${metric === "Total_Fatalities" ? "Total Fatalities" : "Total Fatal Crashes"}:</b>
            <span class="important-tooltip">${d[metric]}</span><br>
            <b>Change:</b> ${change}%`
                )
                .style("left", (event.pageX + 12) + "px")
                .style("top", (event.pageY - 28) + "px")
                .transition().duration(150)
                .style("opacity", 0.9); // use transition for fade-in
        }
    }

    function handleMouseOut(event) {
        d3.select(event.currentTarget)
            .transition().duration(150)
            .attr("r", 5);
        tooltip.transition().duration(200).style("opacity", 0);
    }

    // Attach to both sets of points
    pointsFatalities
        .on("mouseover", (event, d) => handleTooltip(event, d, "Total_Fatalities"))
        .on("mousemove", (event, d) => handleTooltip(event, d, "Total_Fatalities"))
        .on("mouseout", handleMouseOut);

    pointsCrashes
        .on("mouseover", (event, d) => handleTooltip(event, d, "Total_Fatal_Crashes"))
        .on("mousemove", (event, d) => handleTooltip(event, d, "Total_Fatal_Crashes"))
        .on("mouseout", handleMouseOut);
};


