"""Request schema for the read-only Data Assistant."""

from pydantic import BaseModel, Field, field_validator


class AskDataRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)

    @field_validator("question")
    @classmethod
    def validate_question(cls, value: str) -> str:
        question = " ".join(value.split())
        if not question:
            raise ValueError("Question must not be empty.")
        return question
