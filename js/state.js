// State Management for Pharmacy Calculator
// This module provides a central source of truth for all service data

import { servicesData } from "./serviceData.js";

/**
 * The central state object containing all user inputs and application data.
 * Initialized with default values from servicesData.
 */
export const state = {
  services: {},
  preferences: {
    maxInvestment: 15000,
    timeHorizon: 12,
    detailLevel: "detailed",
  },
  lastUpdate: null,
};

/**
 * Initialize the state from the default servicesData
 */
export function initializeState() {
  Object.keys(servicesData).forEach((partKey) => {
    servicesData[partKey].forEach((service) => {
      if (service.isCombined) {
        state.services[service.id] = {
          fields: {},
        };
        service.fields.forEach((field) => {
          state.services[service.id].fields[field.id] = {
            currentVol: field.currentVol,
            potentialVol: field.potentialVol,
          };
        });
      } else if (service.id === "staged-supply") {
        state.services[service.id] = {
          patientPickups: Array(15).fill(0),
        };
      } else if (service.id === "hmr") {
        state.services[service.id] = {
          currentVol: service.currentVol,
          potentialVol: service.potentialVol,
          thirdPartyPercent: 0,
        };
      } else if (service.id === "adalimumab" || service.id === "etanercept") {
        state.services[service.id] = {
          originator: 0,
          biosimilar: 0,
          program: 0,
        };
      } else if (service.id === "rmmr") {
        state.services[service.id] = {
            eligible: "No",
            beds: 0,
            currentVol: service.currentVol,
            potentialVol: service.potentialVol,
        };
      } else if (service.id === "qum") {
          state.services[service.id] = {
              eligible: "No",
              beds: 0,
          };
      } else {
        state.services[service.id] = {
          currentVol: service.currentVol,
          potentialVol: service.potentialVol,
          patientFeeCurrent: service.patientFeeCurrent,
          patientFeePotential: service.patientFeePotential,
        };
      }
    });
  });
  
  state.lastUpdate = Date.now();
  console.log("✓ Application state initialized");
}
