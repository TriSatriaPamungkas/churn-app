import dataModel from "../../model/model_terbaik.json";
import { validasiModel, type ModelNB } from "./naiveBayes";

// Model diekspor dari notebook Google Colab (eksperimen_churn.ipynb) dan divalidasi saat aplikasi dimuat.
export const model: ModelNB = validasiModel(dataModel);
