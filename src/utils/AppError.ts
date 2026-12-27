export interface IFieldError {
  field: string;
  message: string;
}

class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly errors?: IFieldError[] | undefined,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export default AppError;
