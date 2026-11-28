/*
	Winnipeg Transit Pass-Ups by Day
	November 27, 2026
	Jeremy Fuentes Rivera Ramirez
 */
document.addEventListener("DOMContentLoaded", () => {
	/*
	 * Fetches the pass-up records of a day from the City of Winnipeg Open Data Portal.
	 * Throws an error if the HTTP response is not successful.
	 *
	 * param: date  The day to search(YYYY-MM-DD format)
	 * return:      A promise that returns an array of records ordered from the
	 *              most recent to the oldest. It returns an empty array if the 
	 * 				day has no pass-ups
	 */
	const load = async (date) => {
			let url = "https://data.winnipeg.ca/resource/mer2-irmb.json";

			const filteredUrl = `${url}?` +
				`$select=pass_up_type,time,route_number` +
				`&$where=(time >= '${date}T00:00:00') AND (time <= '${date}T23:59:59')` +
				`&$order=time DESC`;

			const response = await fetch(encodeURI(filteredUrl));

			if (!response.ok) {
				throw new Error(`HTTP Error! status: ${response.status}`);
			}

			// Parse the JSON response into a JavaScript object(array)
			const data = await response.json(); // Parsing the data	
			return data;
	};

	/*
	 * Counts the pass-ups by type and by route.
	 *
	 * param: records The pass-up records returned by load
	 * return:        An object with fullBusCounter, wheelchairCounter and
	 *                routeCounts. Each route has its number of pass-ups
	 */
	const countPassUps = (records) => {
		let fullBusCounter = 0;
		let wheelchairCounter = 0;
		const routeCounts = {};

		for (let i = 0; i < records.length; i++) {
			const { pass_up_type, route_number } = records[i];

			if (pass_up_type === "Full Bus Pass-Up") {
				fullBusCounter++;
			} else if (pass_up_type === "Wheelchair User Pass-Up") {
				wheelchairCounter++;
			}

			// Counting the pass-ups of each route(records without a route are skipped)
			if (route_number !== undefined) {
				if (routeCounts[route_number] === undefined) {
					routeCounts[route_number] = 1;
				} else {
					routeCounts[route_number]++;
				}
			}
		}

		return { fullBusCounter, wheelchairCounter, routeCounts };
	};

	/*
	 * Finds the route with the most pass-ups.
	 *
	 * param: 	routeCounts An object with each route and its number of pass-ups
	 * return:  An array with the name of the top route and its number
	 *          of pass-ups.
	 */
	const findTopRoute = (routeCounts) => {
		// Route with the most pass-ups
		let topRoute = null;
		let topRouteCount = 0;

		for (const route in routeCounts) {
			const count = routeCounts[route];   // Value associated to each key
			if (count > topRouteCount) {
				topRoute = route;
				topRouteCount = count;
			}
		}

		return [topRoute, topRouteCount];
	};

	/*
	 * Gets the 3 most recent pass-ups of the day.
	 *
	 * param: records  The pass-up records returned by load. They are already ordered from
	 *                 the most recent to the last one.
	 * return:         An array that can contain a maximum of 3 items. Each item is an array 
	 * 				  that contains route_number, time and pass-up type.
	 */
	const getLastPassUps = (records) => {
		const lastPassUps = [];
		for (let i = 0; i < 3 && i < records.length; i++) {
			lastPassUps[i] = [
				records[i].route_number,
				records[i].time,
				records[i].pass_up_type,
			];
		}

		return lastPassUps;
	};

	/*
	 * Gets the records of a day and calculates the values to display.
	 * Throws an error if load fails.
	 *
	 * param: date  The day to search(YYYY-MM-DD format)
	 * return:      A promise that returns an empty array if the day has no
	 *              records. Otherwise, it will return an object with the full bus count,
	 * 			    the wheelchair count, the top route (with its count) and the
	 *              lastPassUps array
	 */
	const calculateRelevantInformation = async (date) => {
		const records = await load(date);
		
		if (records.length === 0) {
			return records; // Empty object
		} else {
			const { fullBusCounter, wheelchairCounter, routeCounts } = countPassUps(records);
			const [topRoute, topRouteCount] = findTopRoute(routeCounts);
			const lastPassUps = getLastPassUps(records);

			// Building the array of objects
			const result = {};
			result["Full Bus Pass-Up"] = fullBusCounter;
			result["Wheelchair User Pass-Up"] = wheelchairCounter;
			result[topRoute] = topRouteCount;
			result["lastPassUps"] = lastPassUps;

			return result;
		}
	};

	/*
	 * Converts a date-time string to a time in the 12-hour format.
	 *
	 * param: timeStr  The date-time from the API.
	 * return:         The time with AM or PM(for example "8:03 PM)"
	 */
	const formatTime = (timeStr) => {
		// Breaking the time into hours, minutes and AM/PM
		let hours = Number(timeStr.substring(11, 13));
		const minutes = timeStr.substring(14, 16);

		let timeSymbol = "AM";
		if (hours >= 12) {
			timeSymbol = "PM";
		}

		// Converting from 24 hours to 12 hours
		if (hours > 12) {
			hours = hours - 12;
		} else if (hours === 0) {
			hours = 12;
		}

		return `${hours}:${minutes} ${timeSymbol}`;
	};

	/*
	 * Builds the table 1 with the information of pass-ups and the most reported route.
	 *
	 * param: fullBusCount     The number of full bus pass-ups
	 *  	  wheelchairCount  The number of wheelchair user pass-ups
	 *        topRoute         The route with the most pass-ups
	 *        topRouteCount    The number of pass-ups of the top route
	 * return:                 A table element with one header row and one data
	 *                         row.
	 */
	const buildSummaryTable = (fullBusCount, wheelchairCount, topRoute, topRouteCount) => { // NUEVO
		// Creating the header part of the table 1
		const summaryTable = document.createElement("table");
		const summaryHead = document.createElement("thead");
		const summaryHeadRow = document.createElement("tr");

		const thFullBus = document.createElement("th");
		const thWheelchair = document.createElement("th");
		const thTopRoute = document.createElement("th");
		
		thFullBus.textContent = "Full Bus Pass-Ups";
		thWheelchair.textContent = "Wheelchair Pass-Ups";
		thTopRoute.textContent = "Most Reported Route";

		summaryHeadRow.appendChild(thFullBus);
		summaryHeadRow.appendChild(thWheelchair);
		summaryHeadRow.appendChild(thTopRoute);
		summaryHead.appendChild(summaryHeadRow);

		// Creating the body of the table 1
		const summaryBody = document.createElement("tbody");
		const summaryRow = document.createElement("tr");

		const tdFullBus = document.createElement("td");
		const tdWheelchair = document.createElement("td");
		const tdTopRoute = document.createElement("td");

		tdFullBus.textContent = fullBusCount;
		tdWheelchair.textContent = wheelchairCount;		
		tdTopRoute.textContent = `${topRoute} (${topRouteCount})`;

		summaryRow.appendChild(tdFullBus);
		summaryRow.appendChild(tdWheelchair);
		summaryRow.appendChild(tdTopRoute);
		summaryBody.appendChild(summaryRow);

		summaryTable.appendChild(summaryHead);
		summaryTable.appendChild(summaryBody);

		return summaryTable;
	};

	/*
	 * Builds the table 2 with the most recent pass-ups of the day.
	 *
	 * param lastPassUps  The pass-ups to show. The item are in an array.
	 * return             A table element with one header row and one data row
	 *                    per pass-up. It also has the time in 12-hour format.
	 */
	const buildRecordsTable = (lastPassUps) => {
		// The last 3 recent pass-ups 
		const recordsTable = document.createElement("table");
		const recordsHead = document.createElement("thead");
		const recordsHeadRow = document.createElement("tr");

		const thRoute = document.createElement("th");
		const thType = document.createElement("th");
		const thTime = document.createElement("th");

		thRoute.textContent = "Route";
		thType.textContent = "Incident Type";
		thTime.textContent = "Time";

		recordsHeadRow.appendChild(thRoute);
		recordsHeadRow.appendChild(thType);
		recordsHeadRow.appendChild(thTime);
		recordsHead.appendChild(recordsHeadRow);

		const recordsBody = document.createElement("tbody");

		// Getting information about the last 3 pass ups
		for (let i = 0; i < lastPassUps.length; i++) {
			const [routeText, timeStr, typeText] = lastPassUps[i];

			const timeText = formatTime(timeStr);

			const row = document.createElement("tr");

			const tdRoute = document.createElement("td");
			const tdType = document.createElement("td");
			const tdTime = document.createElement("td");

			tdRoute.textContent = routeText;
			tdType.textContent = typeText;
			tdTime.textContent = timeText;

			row.appendChild(tdRoute);
			row.appendChild(tdType);
			row.appendChild(tdTime);
			recordsBody.appendChild(row);
		}

		recordsTable.appendChild(recordsHead);
		recordsTable.appendChild(recordsBody);

		return recordsTable;
	};

	/*
	 * Shows the results of a day. It clears the previous results first. Then, 
	 * it shows both tables if there are pass-ups. In case there are none, a message
	 * is displayed. Also, it displays another error message if the data could not be
	 * loaded.
	 *
	 * param: date  The day to search(YYYY-MM-DD format)
	 * return:      It does not return a value.
	 */
	const showData = async (date) => {
		const container = document.getElementById("table");

		try{
			const info = await calculateRelevantInformation(date);

			container.innerHTML = ""; 

			if (info.length === 0) {
				const p = document.createElement("p");
				p.textContent = "No pass-ups were found for this date. Please choose another date.";
				container.append(p)
			} else {
				const {
					"Full Bus Pass-Up": fullBusCount,
					"Wheelchair User Pass-Up": wheelchairCount,
					lastPassUps,
				} = info;


				// Finding the key that is the route name
				let topRoute = "";
				let topRouteCount = 0;
				for (const key in info) {
					if ((key !== "Full Bus Pass-Up") && (key !== "Wheelchair User Pass-Up") && (key !== "lastPassUps")) {
						topRoute = key;
						topRouteCount = info[key];
					}
				}

				const summaryTable = buildSummaryTable(fullBusCount, wheelchairCount, topRoute, topRouteCount);
				const recordsTable = buildRecordsTable(lastPassUps);

				// Adding both tables to the javascript
				container.appendChild(summaryTable);
				container.appendChild(recordsTable);
			}
		} catch (error) {
			console.error("Failed to fetch Transit Pass-ups data", error.message);
			const p = document.createElement("p");
			p.textContent = "The data could not be loaded. Please try again later.";
			container.append(p)
		}
	};

	// Connecting the html to the javascript.
	const dateInput = document.getElementById("date");
	const searchButton = document.getElementById("search");

	searchButton.addEventListener("click", () => {
		if (dateInput.value === "") {
			document.getElementById("table").textContent = "Please choose a date.";
		} else {
			showData(dateInput.value);
		}
	});
});